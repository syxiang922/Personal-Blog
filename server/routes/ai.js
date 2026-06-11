const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { requiredAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');
const ai = require('../controllers/aiController');
const db = require('../models');
const { log } = require('../services/logService');
const { assertQuota, isXuanxueContext, recordUsage } = require('../services/xuanxueQuotaService');
const { resolveContextKey, getContextFallbackKeys, STYLE_PROMPTS, INTERNAL_DISCLOSURE_GUARD } = require('../services/xuanxueAiContext');
const { loadContextSkill } = require('../services/internalAiService');

const skillsDir = path.join(__dirname, '..', 'skills');
const skillCache = {};
const INTERNAL_AI_CONFIG_KEY = 'internal_ai_config';

function shouldCountXuanxueFollowup(contextType, messages = []) {
  if (!isXuanxueContext(contextType)) return false;
  const conversationMessages = messages.filter(message => message?.role !== 'system');
  return conversationMessages.length > 1;
}

function readCachedFile(cacheKey, filePath) {
  const stat = fs.statSync(filePath);
  if (!skillCache[cacheKey] || skillCache[cacheKey].mtime !== stat.mtimeMs) {
    skillCache[cacheKey] = { content: fs.readFileSync(filePath, 'utf-8'), mtime: stat.mtimeMs };
  }
  return skillCache[cacheKey].content;
}

function loadSkill(category) {
  const dirPath = path.join(skillsDir, category);
  try {
    const files = fs.readdirSync(dirPath).filter(file => file.endsWith('.md')).sort();
    if (!files.length) return null;
    return files
      .map(file => readCachedFile(`${category}/${file}`, path.join(dirPath, file)))
      .join('\n\n---\n\n');
  } catch {
    return null;
  }
}

function loadSelectedSkills(category, files = []) {
  const baseDir = path.resolve(skillsDir);
  const contents = [];

  for (const filename of files) {
    const filePath = path.resolve(path.join(skillsDir, category, filename));
    if (!filePath.startsWith(baseDir) || !fs.existsSync(filePath)) continue;
    contents.push(readCachedFile(`${category}/${filename}`, filePath));
  }

  return contents.length ? contents.join('\n\n---\n\n') : null;
}

async function loadInternalConfig() {
  const record = await db.SiteConfig.findOne({ where: { key: INTERNAL_AI_CONFIG_KEY } });
  if (!record?.value) return { xuanxue: [] };
  try {
    const parsed = JSON.parse(record.value);
    return parsed && typeof parsed === 'object' ? parsed : { xuanxue: [] };
  } catch {
    return { xuanxue: [] };
  }
}

async function resolveInternalContextConfig(contextType) {
  if (!contextType) return null;
  const resolvedKey = resolveContextKey(contextType);
  const config = await loadInternalConfig();
  const list = Array.isArray(config.xuanxue) ? config.xuanxue : [];
  const matched = list.find(item => resolveContextKey(item?.key) === resolvedKey && item.enabled !== 0);
  if (matched) {
    return {
      key: resolvedKey,
      apiKeyId: matched.api_key_id ? Number(matched.api_key_id) : null,
      model: typeof matched.model === 'string' ? matched.model.trim() : '',
    };
  }
  const fallbackKeys = getContextFallbackKeys(resolvedKey);
  for (const fallbackKey of fallbackKeys) {
    const fb = list.find(item => resolveContextKey(item?.key) === fallbackKey && item.enabled !== 0);
    if (fb) {
      return {
        key: resolvedKey,
        apiKeyId: fb.api_key_id ? Number(fb.api_key_id) : null,
        model: typeof fb.model === 'string' ? fb.model.trim() : '',
      };
    }
  }
  return null;
}

async function prepareApiKeyUsage(apiKeyRecord) {
  if (!apiKeyRecord) {
    const error = new Error('未找到已绑定的对外 API 密钥');
    error.statusCode = 404;
    throw error;
  }

  if (!apiKeyRecord.is_active) {
    const error = new Error('绑定的对外 API 密钥已被禁用');
    error.statusCode = 403;
    throw error;
  }

  if (apiKeyRecord.expires_at && new Date(apiKeyRecord.expires_at) < new Date()) {
    const error = new Error('绑定的对外 API 密钥已过期');
    error.statusCode = 403;
    throw error;
  }

  const today = new Date().toISOString().slice(0, 10);
  const usageDate = apiKeyRecord.last_used_at?.toISOString().slice(0, 10);
  const usageCount = usageDate === today ? (apiKeyRecord.usage_count || 0) : 0;

  if (usageCount >= apiKeyRecord.rate_limit_per_day) {
    const error = new Error('已超过每日调用限制');
    error.statusCode = 429;
    throw error;
  }

  if (apiKeyRecord.total_limit > 0 && (apiKeyRecord.total_used || 0) >= apiKeyRecord.total_limit) {
    const error = new Error('已超过总调用限制');
    error.statusCode = 429;
    throw error;
  }

  return { apiKey: apiKeyRecord, usageCount };
}

async function pipeResponseStream(body, res, onFinish) {
  let finished = false;
  const finalize = async () => {
    if (finished) return;
    finished = true;
    await onFinish();
  };

  if (!body) {
    res.end();
    await finalize();
    return;
  }

  if (typeof body[Symbol.asyncIterator] === 'function') {
    try {
      for await (const chunk of body) {
        res.write(chunk);
      }
    } finally {
      res.end();
      await finalize();
    }
    return;
  }

  body.on('data', chunk => res.write(chunk));
  body.on('end', () => {
    res.end();
    finalize().catch(() => {});
  });
  body.on('error', () => {
    res.end();
    finalize().catch(() => {});
  });
}

router.post('/external/chat', async (req, res) => {
  const startTime = Date.now();
  const logError = async (responseCode, detail) => {
    await log('api', detail, { req, responseCode, responseTime: Date.now() - startTime });
  };

  try {
    const rawKey = req.headers['x-api-key'];
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace(/^Bearer\s+/i, '');
    const {
      messages,
      model: modelId,
      stream,
      context_type,
      skill_category,
      skill_files,
      style,
    } = req.body;

    console.log('[AI请求调试] 收到请求 - style:', style, '| context_type:', context_type);

    let apiKey = null;
    let usageCount = 0;

    if (!messages || !messages.length) {
      return res.status(400).json({ code: 400, msg: 'messages 不能为空' });
    }

    if (!rawKey && token) {
      try {
        const jwt = require('jsonwebtoken');
        const config = require('../config');
        const decoded = jwt.verify(token, config.jwt.secret);
        const user = await db.User.findByPk(decoded.id || decoded.userId);
        if (!user || user.status !== 1) {
          return res.status(401).json({ code: 401, msg: '用户已被禁用' });
        }

        req.user = user;
        if (shouldCountXuanxueFollowup(context_type, messages)) {
          await assertQuota(user, 'followup');
        }
        const internalContextConfig = await resolveInternalContextConfig(context_type);
        if (internalContextConfig?.apiKeyId) {
          const prepared = await prepareApiKeyUsage(await db.AiApiKey.findByPk(internalContextConfig.apiKeyId));
          apiKey = prepared.apiKey;
          usageCount = prepared.usageCount;
        }
        req.internalContextConfig = internalContextConfig;
      } catch (error) {
        if (error?.statusCode) {
          return res.status(error.statusCode).json({ code: error.statusCode, msg: error.message });
        }
        return res.status(401).json({ code: 401, msg: '登录已过期' });
      }
    } else if (!rawKey) {
      return res.status(401).json({ code: 401, msg: '缺少 X-API-Key' });
    } else {
      const verifiedKey = await db.AiApiKey.verifyKey(rawKey);
      if (!verifiedKey) return res.status(401).json({ code: 401, msg: '无效的 API Key' });
      try {
        const prepared = await prepareApiKeyUsage(verifiedKey);
        apiKey = prepared.apiKey;
        usageCount = prepared.usageCount;
      } catch (error) {
        return res.status(error.statusCode || 500).json({ code: error.statusCode || 500, msg: error.message });
      }
    }

    const contextPrompts = {
      meihua: loadSkill('meihua') || '你是一位精通梅花易数的大师，请根据用户的问题进行分析和解答。',
      liuyao: loadSkill('liuyao') || '你是一位精通六爻占卜的大师，请根据用户的问题进行分析和解答。',
      ziwei: loadSkill('ziwei') || '你是一位精通紫微斗数的大师，请根据用户的问题进行分析和解答。',
    };

    const internalContextConfig = req.internalContextConfig || null;
    const preferredModelId = modelId || internalContextConfig?.model || '';

    let modelRecord = null;
    if (preferredModelId) {
      modelRecord = await db.AiModel.findOne({ where: { model: preferredModelId, is_active: 1 } });
      if (!modelRecord) {
        return res.status(404).json({ code: 404, msg: '指定模型不存在或未启用' });
      }
    }
    if (!modelRecord && apiKey?.allowed_models?.length) {
      modelRecord = await db.AiModel.findOne({
        where: { model: apiKey.allowed_models, is_default: 1, is_active: 1 },
      });
    }
    if (!modelRecord && apiKey?.allowed_models?.length) {
      modelRecord = await db.AiModel.findOne({
        where: { model: apiKey.allowed_models, is_active: 1 },
        order: [['sort_order', 'ASC']],
      });
    }
    if (!modelRecord) {
      modelRecord = await db.AiModel.findOne({ where: { is_default: 1, is_active: 1 } });
    }
    if (!modelRecord) {
      modelRecord = await db.AiModel.findOne({ where: { is_active: 1 }, order: [['sort_order', 'ASC']] });
    }
    if (!modelRecord) {
      return res.status(503).json({ code: 503, msg: '暂无可用的 AI 模型' });
    }

    if (apiKey && apiKey.allowed_models && apiKey.allowed_models.length && !apiKey.allowed_models.includes(modelRecord.model)) {
      return res.status(403).json({ code: 403, msg: '该 Key 无权使用此模型' });
    }

    const fetchApi = globalThis.fetch || require('node-fetch');
    const decKey = db.AiModel.decryptKey(modelRecord.api_key_encrypted);
    const isAnthropic = modelRecord.provider === 'anthropic' || modelRecord.endpoint.includes('/anthropic');
    const url = db.AiModel.resolveEndpoint(modelRecord.endpoint, modelRecord.provider);

    const selectedSkillFiles = Array.isArray(skill_files)
      ? skill_files.filter(item => typeof item === 'string' && item.trim())
      : [];
    const selectedSkillContent = skill_category && selectedSkillFiles.length
      ? loadSelectedSkills(skill_category, selectedSkillFiles)
      : null;

    let systemContent = '';
    if (selectedSkillContent) {
      systemContent = selectedSkillContent;
    } else if (context_type && contextPrompts[context_type]) {
      systemContent = contextPrompts[context_type];
    }
    if (!systemContent && context_type) {
      const resolvedContextType = resolveContextKey(context_type);
      systemContent = loadContextSkill(resolvedContextType) || contextPrompts[resolvedContextType] || '';
    }

    const modelPrompt = modelRecord.system_prompt ? modelRecord.system_prompt.trim() : '';
    if (modelPrompt) {
      systemContent = systemContent ? `${systemContent}\n\n${modelPrompt}` : modelPrompt;
    }

    // 追加风格提示（大白话/传统命理）
    const styleKey = style || 'plain';
    const stylePrompt = STYLE_PROMPTS[styleKey];
    console.log('[AI风格调试] style参数:', style, '| styleKey:', styleKey, '| stylePrompt存在:', !!stylePrompt);
    if (stylePrompt) {
      systemContent = systemContent ? `${systemContent}\n\n${stylePrompt}` : stylePrompt;
    }

    if (context_type && /bazi|qiangu|shichen/i.test(resolveContextKey(context_type))) {
      systemContent = systemContent ? `${systemContent}\n\n${INTERNAL_DISCLOSURE_GUARD}` : INTERNAL_DISCLOSURE_GUARD;
    }

    const finalMessages = [...messages];
    if (systemContent) {
      const existingSystemIdx = finalMessages.findIndex(message => message.role === 'system');
      if (existingSystemIdx >= 0) {
        let existingContent = finalMessages[existingSystemIdx].content;
        // 大白话模式下，覆盖命书体要求
        if (styleKey === 'plain') {
          existingContent = existingContent
            .replace('整体文风尽量写成命书体，要求成段、有象、有判断、有提醒，不要只写简短清单。', '整体文风要求通俗易懂、口语化，禁用命理术语，用日常比喻代替。')
            .replace('语言可以古雅一些，但必须现代人能看懂', '语言必须通俗易懂，完全口语化');
        }
        finalMessages[existingSystemIdx] = {
          role: 'system',
          content: `${systemContent}\n\n${existingContent}`,
        };
      } else {
        finalMessages.unshift({ role: 'system', content: systemContent });
      }
    }

    const finishCall = async (responseCode = 200) => {
      if (apiKey) {
        await apiKey.update({
          usage_count: usageCount + 1,
          total_used: (apiKey.total_used || 0) + 1,
          last_used_at: new Date(),
        });
      }
      if (responseCode < 400 && shouldCountXuanxueFollowup(context_type, messages)) {
        await recordUsage(req, 'followup', `${context_type} 追问`);
      }
      await log(
        'api',
        `AI外部调用: key=${apiKey?.name || 'admin'} model=${modelRecord.model} stream=${!!stream}`,
        { req, responseCode, responseTime: Date.now() - startTime }
      );
    };

    if (isAnthropic) {
      const sysMsg = finalMessages.find(message => message.role === 'system');
      const userMsgs = finalMessages.filter(message => message.role !== 'system');
      const body = {
        model: modelRecord.model,
        max_tokens: db.AiModel.normalizeMaxTokens(modelRecord.max_tokens),
        system: sysMsg?.content || '',
        messages: userMsgs.map(message => ({
          role: message.role === 'assistant' ? 'assistant' : 'user',
          content: [{ type: 'text', text: message.content }],
        })),
      };
      if (stream) body.stream = true;

      const resp = await fetchApi(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': decKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        await logError(
          resp.status,
          `AI外部调用失败: key=${apiKey?.name || 'admin'} model=${modelRecord.model} upstream=${resp.status} ${text.substring(0, 100)}`
        );
        return res.status(resp.status).json({ code: resp.status, msg: text.substring(0, 200) });
      }

      if (stream) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        await pipeResponseStream(resp.body, res, () => finishCall(200));
      } else {
        const data = await resp.json();
        await finishCall(200);
        res.json({ code: 200, data });
      }
      return;
    }

    const body = {
      model: modelRecord.model,
      messages: finalMessages.map(message => ({ role: message.role, content: message.content })),
      temperature: modelRecord.temperature || 0.9,
      max_tokens: db.AiModel.normalizeMaxTokens(modelRecord.max_tokens),
    };
    if (modelRecord.enable_thinking) body.enable_thinking = true;
    if (stream) body.stream = true;

    const resp = await fetchApi(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${decKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      await logError(
        resp.status,
        `AI外部调用失败: key=${apiKey?.name || 'admin'} model=${modelRecord.model} upstream=${resp.status} ${text.substring(0, 100)}`
      );
      return res.status(resp.status).json({ code: resp.status, msg: text.substring(0, 200) });
    }

    if (stream) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      await pipeResponseStream(resp.body, res, () => finishCall(200));
    } else {
      const data = await resp.json();
      await finishCall(200);
      res.json({ code: 200, data });
    }
  } catch (error) {
    console.error('AI external chat error:', error);
    await logError(500, `AI外部调用异常: ${error.message}`);
    if (!res.headersSent) {
      res.status(500).json({ code: 500, msg: error.message });
    } else {
      res.end();
    }
  }
});

router.use(requiredAuth, admin);

router.get('/models', checkPermission('ai_model'), ai.list);
router.post('/models', checkPermission('ai_model'), ai.create);
router.put('/models/:id', checkPermission('ai_model'), ai.update);
router.delete('/models/:id', checkPermission('ai_model'), ai.remove);
router.post('/models/:id/clone', checkPermission('ai_model'), ai.clone);
router.post('/models/:id/test', checkPermission('ai_model'), ai.test);

router.get('/keys', checkPermission('ai_model'), ai.listKeys);
router.post('/keys', checkPermission('ai_model'), ai.createKey);
router.put('/keys/:id', checkPermission('ai_model'), ai.updateKey);
router.delete('/keys/:id', checkPermission('ai_model'), ai.removeKey);
router.get('/internal-config', checkPermission('ai_model'), ai.getInternalConfig);
router.put('/internal-config', checkPermission('ai_model'), ai.updateInternalConfig);

module.exports = router;
