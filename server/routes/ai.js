const router = require('express').Router();
const { requiredAuth } = require('../middleware/auth');
const admin = require('../middleware/admin');
const { checkPermission } = require('../middleware/permission');
const ai = require('../controllers/aiController');
const db = require('../models');
const { log } = require('../services/logService');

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

router.post('/external/chat', async (req, res) => {
  const rawKey = req.headers['x-api-key'];
  if (!rawKey) return res.status(401).json({ code: 401, msg: '缺少 X-API-Key' });

  const apiKey = await db.AiApiKey.verifyKey(rawKey);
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

  const { messages, model: modelId, stream } = req.body;
  if (!messages || !messages.length) return res.status(400).json({ code: 400, msg: 'messages 不能为空' });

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

  if (apiKey.allowed_models && apiKey.allowed_models.length && !apiKey.allowed_models.includes(modelRecord.model)) {
    return res.status(403).json({ code: 403, msg: '该 Key 无权使用此模型' });
  }

  const fetchApi = globalThis.fetch || require('node-fetch');
  const decKey = db.AiModel.decryptKey(modelRecord.api_key_encrypted);
  const isAnthropic = modelRecord.endpoint.includes('/anthropic');

  try {
    if (isAnthropic) {
      const sysMsg = messages.find(m => m.role === 'system');
      const userMsgs = messages.filter(m => m.role !== 'system');
      const body = {
        model: modelRecord.model,
        max_tokens: modelRecord.max_tokens || 2000,
        system: sysMsg?.content || '',
        messages: userMsgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: [{ type: 'text', text: m.content }] })),
      };
      const resp = await fetchApi(modelRecord.endpoint.replace(/\/$/, '') + '/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': decKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        return res.status(resp.status).json({ code: resp.status, msg: t.substring(0, 200) });
      }
      const data = await resp.json();
      await apiKey.update({ usage_count: usageCount + 1, last_used_at: new Date() });
      await log('api', `AI外部调用: key=${apiKey.name} model=${modelRecord.model}`, { req });
      res.json({ code: 200, data });
    } else {
      const body = {
        model: modelRecord.model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: modelRecord.temperature || 0.9,
        max_tokens: modelRecord.max_tokens || 2000,
      };
      const resp = await fetchApi(modelRecord.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${decKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      });
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        return res.status(resp.status).json({ code: resp.status, msg: t.substring(0, 200) });
      }
      const data = await resp.json();
      await apiKey.update({ usage_count: usageCount + 1, last_used_at: new Date() });
      await log('api', `AI外部调用: key=${apiKey.name} model=${modelRecord.model}`, { req });
      res.json({ code: 200, data });
    }
  } catch (e) {
    await log('api', `AI外部调用失败: ${e.message}`, { req }).catch(() => {});
    res.status(500).json({ code: 500, msg: e.message });
  }
});

module.exports = router;
