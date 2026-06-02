const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { requiredAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');
const ai = require('../controllers/aiController');
const db = require('../models');
const { log } = require('../services/logService');

const skillsDir = path.join(__dirname, '..', 'skills');
const skillCache = {};
function loadSkill(name) {
  const dirPath = path.join(skillsDir, name);
  try {
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.md')).sort();
    if (!files.length) return null;
    const parts = [];
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      const cacheKey = `${name}/${file}`;
      if (!skillCache[cacheKey] || skillCache[cacheKey].mtime !== stat.mtimeMs) {
        skillCache[cacheKey] = { content: fs.readFileSync(filePath, 'utf-8'), mtime: stat.mtimeMs };
      }
      parts.push(skillCache[cacheKey].content);
    }
    return parts.join('\n\n---\n\n');
  } catch {
    return null;
  }
}

router.post('/external/chat', async (req, res) => {
  const startTime = Date.now();
  const logError = async (responseCode, detail) => {
    await log('api', detail, { req, responseCode, responseTime: Date.now() - startTime });
  };
  try {
    const rawKey = req.headers['x-api-key'];
    const authHeader = req.headers['authorization'];
    const token = authHeader?.replace(/^Bearer\s+/i, '');
    let apiKey = null;

    // 管理员通过 Bearer token 访问（无需 API Key）
    if (!rawKey && token) {
      try {
        const jwt = require('jsonwebtoken');
        const config = require('../config');
        const decoded = jwt.verify(token, config.jwt.secret);
        const user = await db.User.findByPk(decoded.id || decoded.userId);
        if (!user || user.status !== 1) return res.status(401).json({ code: 401, msg: '用户已禁用' });
      } catch (e) {
        return res.status(401).json({ code: 401, msg: '登录已过期' });
      }
    } else if (!rawKey) {
      return res.status(401).json({ code: 401, msg: '缺少 X-API-Key' });
    } else {
      apiKey = await db.AiApiKey.verifyKey(rawKey);
      if (!apiKey) return res.status(401).json({ code: 401, msg: '无效的 API Key' });

      if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
        return res.status(403).json({ code: 403, msg: 'API Key 已过期' });
      }

      const today = new Date().toISOString().slice(0, 10);
      const usageDate = apiKey.last_used_at?.toISOString().slice(0, 10);
      const usageCount = usageDate === today ? (apiKey.usage_count || 0) : 0;

      if (usageCount >= apiKey.rate_limit_per_day) {
        return res.status(429).json({ code: 429, msg: '已超出每日调用限额' });
      }

      if (apiKey.total_limit > 0 && (apiKey.total_used || 0) >= apiKey.total_limit) {
        return res.status(429).json({ code: 429, msg: '已超出总调用限额' });
      }
    }

    const { messages, model: modelId, stream, context_type } = req.body;
    if (!messages || !messages.length) return res.status(400).json({ code: 400, msg: 'messages 不能为空' });

    const contextPrompts = {
      bazi: loadSkill('bazi') || '你是一位精通八字命理的玄学大师，请用专业而易懂的语言进行解答。',
      meihua: loadSkill('meihua') || '你是一位精通梅花易数的大师，请根据用户的问题进行分析和解答。',
      liuyao: loadSkill('liuyao') || '你是一位精通六爻占卜的大师，请根据用户的问题进行分析和解答。',
      ziwei: loadSkill('ziwei') || '你是一位精通紫微斗数的大师，请根据用户的问题进行分析和解答。',
    };

    let modelRecord;
    if (modelId) {
      modelRecord = await db.AiModel.findOne({ where: { model: modelId, is_active: 1 } });
    }
    if (!modelRecord) {
      modelRecord = await db.AiModel.findOne({ where: { is_default: 1, is_active: 1 } });
    }
    if (!modelRecord) {
      modelRecord = await db.AiModel.findOne({ where: { is_active: 1 }, order: [['sort_order', 'ASC']] });
    }
    if (!modelRecord) return res.status(503).json({ code: 503, msg: '暂无可用的 AI 模型' });

    if (apiKey && apiKey.allowed_models && apiKey.allowed_models.length && !apiKey.allowed_models.includes(modelRecord.model)) {
      return res.status(403).json({ code: 403, msg: '该 Key 无权使用此模型' });
    }

    const fetchApi = globalThis.fetch || require('node-fetch');
    const decKey = db.AiModel.decryptKey(modelRecord.api_key_encrypted);
    const isAnthropic = modelRecord.provider === 'anthropic' || modelRecord.endpoint.includes('/anthropic');
    const url = db.AiModel.resolveEndpoint(modelRecord.endpoint, modelRecord.provider);

// 注入系统提示词
    let finalMessages = [...messages];
    let systemContent = '';
    if (context_type && contextPrompts[context_type]) {
      systemContent = contextPrompts[context_type];
    }
    const modelPrompt = modelRecord.system_prompt ? modelRecord.system_prompt.trim() : '';
    if (modelPrompt) {
      systemContent = systemContent ? systemContent + '\n\n' + modelPrompt : modelPrompt;
    }
    if (systemContent) {
      const existingSystemIdx = finalMessages.findIndex(m => m.role === 'system');
      if (existingSystemIdx >= 0) {
        finalMessages[existingSystemIdx] = { role: 'system', content: systemContent + '\n\n' + finalMessages[existingSystemIdx].content };
      } else {
        finalMessages.unshift({ role: 'system', content: systemContent });
      }
    }

    const finishCall = async (responseCode = 200) => {
      if (apiKey) {
        await apiKey.update({ usage_count: usageCount + 1, total_used: (apiKey.total_used || 0) + 1, last_used_at: new Date() });
      }
      await log('api', `AI外部调用: key=${apiKey?.name || 'admin'} model=${modelRecord.model} stream=${!!stream}`, { req, responseCode, responseTime: Date.now() - startTime });
    };

    if (isAnthropic) {
      const sysMsg = finalMessages.find(m => m.role === 'system');
      const userMsgs = finalMessages.filter(m => m.role !== 'system');
      const body = {
        model: modelRecord.model,
        max_tokens: modelRecord.max_tokens || 2000,
        system: sysMsg?.content || '',
        messages: userMsgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: [{ type: 'text', text: m.content }] })),
      };
      if (stream) body.stream = true;

      const resp = await fetchApi(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': decKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        await logError(resp.status, `AI外部调用失败: key=${apiKey?.name || 'admin'} model=${modelRecord.model} upstream=${resp.status} ${t.substring(0, 100)}`);
        return res.status(resp.status).json({ code: resp.status, msg: t.substring(0, 200) });
      }

      if (stream) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        const reader = resp.body;
        reader.on('data', (chunk) => res.write(chunk));
        reader.on('end', () => { res.end(); finishCall(200).catch(() => {}); });
        reader.on('error', (e) => { res.end(); });
        req.on('close', () => { reader.destroy(); });
      } else {
        const data = await resp.json();
        await finishCall(200);
        res.json({ code: 200, data });
      }
    } else {
      const body = {
        model: modelRecord.model,
        messages: finalMessages.map(m => ({ role: m.role, content: m.content })),
        temperature: modelRecord.temperature || 0.9,
        max_tokens: modelRecord.max_tokens || 2000,
      };
      if (modelRecord.enable_thinking) body.enable_thinking = true;
      if (stream) body.stream = true;

      const resp = await fetchApi(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${decKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        await logError(resp.status, `AI外部调用失败: key=${apiKey?.name || 'admin'} model=${modelRecord.model} upstream=${resp.status} ${t.substring(0, 100)}`);
        return res.status(resp.status).json({ code: resp.status, msg: t.substring(0, 200) });
      }

      if (stream) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        const reader = resp.body;
        reader.on('data', (chunk) => res.write(chunk));
        reader.on('end', () => { res.end(); finishCall(200).catch(() => {}); });
        reader.on('error', (e) => { res.end(); });
        req.on('close', () => { reader.destroy(); });
      } else {
        const data = await resp.json();
        await finishCall(200);
        res.json({ code: 200, data });
      }
    }
  } catch (e) {
    console.error('AI外部调用异常:', e);
    await logError(500, `AI外部调用异常: ${e.message}`);
    if (!res.headersSent) {
      res.status(500).json({ code: 500, msg: e.message });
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
router.post('/models/:id/test', checkPermission('ai_model'), ai.test);

router.get('/keys', checkPermission('ai_model'), ai.listKeys);
router.post('/keys', checkPermission('ai_model'), ai.createKey);
router.put('/keys/:id', checkPermission('ai_model'), ai.updateKey);
router.delete('/keys/:id', checkPermission('ai_model'), ai.removeKey);

module.exports = router;
