const fs = require('fs');
const path = require('path');
const db = require('../models');
const { getContextMeta, getContextFallbackKeys, resolveContextKey } = require('./xuanxueAiContext');

const fetchApi = globalThis.fetch || require('node-fetch');
const skillsDir = path.join(__dirname, '..', 'skills');
const INTERNAL_AI_CONFIG_KEY = 'internal_ai_config';
const skillCache = {};

function readCachedFile(cacheKey, filePath) {
  const stat = fs.statSync(filePath);
  if (!skillCache[cacheKey] || skillCache[cacheKey].mtime !== stat.mtimeMs) {
    skillCache[cacheKey] = {
      content: fs.readFileSync(filePath, 'utf-8'),
      mtime: stat.mtimeMs,
    };
  }
  return skillCache[cacheKey].content;
}

function loadCategorySkill(category) {
  const dirPath = path.join(skillsDir, category);
  try {
    const result = [];
    function walk(dir, relPath = '') {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        const rel = relPath ? `${relPath}/${e.name}` : e.name;
        if (e.isDirectory()) {
          walk(full, rel);
        } else if (e.name.endsWith('.md')) {
          result.push({ rel, full });
        }
      }
    }
    walk(dirPath);
    if (!result.length) return '';
    result.sort((a, b) => a.rel.localeCompare(b.rel));
    return result.map(f => readCachedFile(`${category}/${f.rel}`, f.full)).join('\n\n---\n\n');
  } catch {
    return '';
  }
}

function loadContextSkill(contextType) {
  const meta = getContextMeta(contextType);
  if (!meta) return '';
  if (!meta.files?.length) return loadCategorySkill(meta.category);
  return meta.files
    .map(file => {
      const filePath = path.join(skillsDir, meta.category, file);
      if (!fs.existsSync(filePath)) return '';
      return readCachedFile(`${meta.category}/${file}`, filePath);
    })
    .filter(Boolean)
    .join('\n\n---\n\n');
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

async function selectModel(preferredModelId, apiKey) {
  let modelRecord = null;

  if (preferredModelId) {
    modelRecord = await db.AiModel.findOne({ where: { model: preferredModelId, is_active: 1 } });
    if (!modelRecord) {
      const error = new Error('指定模型不存在或未启用');
      error.statusCode = 404;
      throw error;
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
    const error = new Error('暂无可用的 AI 模型');
    error.statusCode = 503;
    throw error;
  }

  if (apiKey?.allowed_models?.length && !apiKey.allowed_models.includes(modelRecord.model)) {
    const error = new Error('该密钥无权使用当前模型');
    error.statusCode = 403;
    throw error;
  }

  return modelRecord;
}

function extractResponseText(data, isAnthropic) {
  if (isAnthropic) {
    const textBlock = (data.content || []).find(block => block.type === 'text');
    return textBlock?.text || '';
  }
  return data?.choices?.[0]?.message?.content || '';
}

async function callInternalContextChat({ contextType, messages, model: requestedModel = '', timeoutMs = 90000, temperature }) {
  const contextConfig = await resolveInternalContextConfig(contextType);
  const resolvedContextType = resolveContextKey(contextType);
  const prepared = contextConfig?.apiKeyId
    ? await prepareApiKeyUsage(await db.AiApiKey.findByPk(contextConfig.apiKeyId))
    : { apiKey: null, usageCount: 0 };

  const modelRecord = await selectModel(requestedModel || contextConfig?.model || '', prepared.apiKey);
  const isAnthropic = modelRecord.provider === 'anthropic' || modelRecord.endpoint.includes('/anthropic');
  const url = db.AiModel.resolveEndpoint(modelRecord.endpoint, modelRecord.provider);
  const decKey = db.AiModel.decryptKey(modelRecord.api_key_encrypted);
  const contextSkill = loadContextSkill(resolvedContextType);
  const modelPrompt = modelRecord.system_prompt ? modelRecord.system_prompt.trim() : '';
  const systemContent = [contextSkill, modelPrompt].filter(Boolean).join('\n\n');
  const finalMessages = Array.isArray(messages) ? [...messages] : [];

  if (systemContent) {
    const existingSystemIdx = finalMessages.findIndex(message => message.role === 'system');
    if (existingSystemIdx >= 0) {
      finalMessages[existingSystemIdx] = {
        role: 'system',
        content: `${systemContent}\n\n${finalMessages[existingSystemIdx].content}`,
      };
    } else {
      finalMessages.unshift({ role: 'system', content: systemContent });
    }
  }

  let response;
  if (isAnthropic) {
    const systemMessage = finalMessages.find(message => message.role === 'system');
    const userMessages = finalMessages.filter(message => message.role !== 'system');
    response = await fetchApi(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': decKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: modelRecord.model,
        max_tokens: db.AiModel.normalizeMaxTokens(modelRecord.max_tokens),
        system: systemMessage?.content || '',
        messages: userMessages.map(message => ({
          role: message.role === 'assistant' ? 'assistant' : 'user',
          content: [{ type: 'text', text: message.content }],
        })),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } else {
    const body = {
      model: modelRecord.model,
      messages: finalMessages,
      temperature: Number.isFinite(Number(temperature)) ? Number(temperature) : (modelRecord.temperature || 0.9),
      max_tokens: db.AiModel.normalizeMaxTokens(modelRecord.max_tokens),
    };
    if (modelRecord.enable_thinking) body.enable_thinking = true;

    response = await fetchApi(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${decKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    const error = new Error(text.substring(0, 200) || `AI API returned ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }

  const data = await response.json();
  if (prepared.apiKey) {
    await prepared.apiKey.update({
      usage_count: prepared.usageCount + 1,
      total_used: (prepared.apiKey.total_used || 0) + 1,
      last_used_at: new Date(),
    });
  }

  // 更新对内配置中该配置条目的独立计数
  try {
    const config = await loadInternalConfig();
    const list = Array.isArray(config.xuanxue) ? config.xuanxue : [];
    const today = new Date().toISOString().slice(0, 10);
    const entry = list.find(item => resolveContextKey(item?.key) === resolvedContextType);
    if (entry) {
      if (entry._usage_date !== today) {
        entry._usage_date = today;
        entry._daily_usage = 0;
      }
      entry._daily_usage = (entry._daily_usage || 0) + 1;
      const record = await db.SiteConfig.findOne({ where: { key: INTERNAL_AI_CONFIG_KEY } });
      if (record) await record.update({ value: JSON.stringify(config) });
    }
  } catch (e) {
    console.error('更新对内配置用量失败:', e.message);
  }

  return {
    data,
    text: extractResponseText(data, isAnthropic),
    model: modelRecord.model,
    contextType: resolvedContextType,
  };
}

module.exports = {
  callInternalContextChat,
  loadContextSkill,
  resolveInternalContextConfig,
};
