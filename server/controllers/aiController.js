const db = require('../models');
const { log } = require('../services/logService');
const { XUANXUE_CONTEXTS, resolveContextKey } = require('../services/xuanxueAiContext');

const INTERNAL_AI_CONFIG_KEY = 'internal_ai_config';

function buildDefaultInternalConfig() {
  return {
    xuanxue: XUANXUE_CONTEXTS.map(item => ({
      key: item.key,
      name: item.name,
      api_key_id: null,
      model: '',
      enabled: 1,
    })),
  };
}

function normalizeInternalConfig(rawConfig) {
  const source = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  const xuanxueMap = new Map(
    Array.isArray(source.xuanxue)
      ? source.xuanxue
        .filter(item => item && typeof item === 'object' && item.key)
        .map(item => [resolveContextKey(item.key), item])
      : []
  );

  return {
    xuanxue: XUANXUE_CONTEXTS.map(item => {
      const current = xuanxueMap.get(item.key) || {};
      return {
        key: item.key,
        name: item.name,
        api_key_id: Number.isInteger(current.api_key_id) ? current.api_key_id : (current.api_key_id ? Number(current.api_key_id) : null),
        model: typeof current.model === 'string' ? current.model.trim() : '',
        enabled: current.enabled === 0 ? 0 : 1,
      };
    }),
  };
}

async function getStoredInternalConfig() {
  const record = await db.SiteConfig.findOne({ where: { key: INTERNAL_AI_CONFIG_KEY } });
  if (!record?.value) return buildDefaultInternalConfig();
  try {
    return normalizeInternalConfig(JSON.parse(record.value));
  } catch {
    return buildDefaultInternalConfig();
  }
}

exports.list = async (req, res) => {
  try {
    const models = await db.AiModel.findAll({
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    const result = models.map((m) => {
      const obj = m.toJSON();
      if (obj.api_key_encrypted) {
        const plain = db.AiModel.decryptKey(obj.api_key_encrypted);
        obj.api_key_masked = plain.slice(0, 6) + '****' + plain.slice(-4);
      } else {
        obj.api_key_masked = '';
      }
      delete obj.api_key_encrypted;
      return obj;
    });
    res.json({ code: 200, data: result });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const data = db.AiModel.normalizePayload(req.body);
    if (data.api_key) {
      db.AiModel.assertHeaderSafe(data.api_key, 'API Key');
      data.api_key_encrypted = db.AiModel.encryptKey(data.api_key);
      delete data.api_key;
    }
    const model = await db.AiModel.create(data);
    if (data.is_default) {
      await db.AiModel.update({ is_default: 0 }, { where: { id: { [db.Sequelize.Op.ne]: model.id } } });
    }
    await log('admin', `Create AI model: ${data.name}`, { req });
    res.json({ code: 200, msg: 'Created successfully', data: model });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    const data = db.AiModel.normalizePayload(req.body);
    if (data.api_key) {
      db.AiModel.assertHeaderSafe(data.api_key, 'API Key');
      data.api_key_encrypted = db.AiModel.encryptKey(data.api_key);
      delete data.api_key;
    } else {
      delete data.api_key;
    }
    await db.AiModel.update(data, { where: { id: req.params.id } });
    if (data.is_default) {
      await db.AiModel.update({ is_default: 0 }, { where: { id: { [db.Sequelize.Op.ne]: req.params.id } } });
    }
    await log('admin', `Update AI model ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: 'Updated successfully' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.AiModel.destroy({ where: { id: req.params.id } });
    await log('admin', `Delete AI model ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: 'Deleted successfully' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.clone = async (req, res) => {
  try {
    const source = await db.AiModel.findByPk(req.params.id);
    if (!source) return res.json({ code: 404, msg: 'Model not found' });

    const payload = db.AiModel.normalizePayload(req.body || {});
    const name = payload.name || `${source.name} Copy`;
    const modelId = payload.model || '';

    if (!modelId) {
      return res.json({ code: 400, msg: 'Model ID is required' });
    }

    const copyData = {
      name,
      provider: source.provider,
      endpoint: source.endpoint,
      api_key_encrypted: source.api_key_encrypted,
      model: modelId,
      temperature: source.temperature,
      max_tokens: source.max_tokens,
      is_default: 0,
      is_active: source.is_active,
      sort_order: source.sort_order,
      system_prompt: source.system_prompt,
      enable_thinking: source.enable_thinking,
      remark: payload.remark || source.remark,
    };

    const model = await db.AiModel.create(copyData);
    await log('admin', `Clone AI model from ID ${req.params.id} to ID ${model.id}`, { req });
    res.json({ code: 200, msg: 'Cloned successfully', data: model });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.test = async (req, res) => {
  try {
    const model = await db.AiModel.findByPk(req.params.id);
    if (!model) return res.json({ code: 404, msg: 'Model not found' });

    const apiKey = db.AiModel.decryptKey(model.api_key_encrypted);
    db.AiModel.assertHeaderSafe(apiKey, 'API Key');

    const fetch = globalThis.fetch || require('node-fetch');
    const isAnthropic = model.provider === 'anthropic' || model.endpoint.includes('/anthropic');
    const url = db.AiModel.resolveEndpoint(model.endpoint, model.provider);
    const diagnostics = `provider=${model.provider || 'openai'}, endpoint=${url}, model=${model.model}`;

    let resp;
    if (isAnthropic) {
      resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model.model,
          max_tokens: 100,
          system: 'You are a helpful assistant.',
          messages: [{ role: 'user', content: [{ type: 'text', text: 'Say OK' }] }],
        }),
        signal: AbortSignal.timeout(15000),
      });
    } else {
      resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model.model,
          max_tokens: 100,
          messages: [
            { role: 'system', content: 'You are a helpful assistant.' },
            { role: 'user', content: 'Say OK' },
          ],
          temperature: 0.5,
        }),
        signal: AbortSignal.timeout(15000),
      });
    }

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      return res.json({ code: 500, msg: `HTTP ${resp.status}: ${text.substring(0, 200)} [${diagnostics}]` });
    }

    const data = await resp.json();
    res.json({ code: 200, msg: `Connection successful [${diagnostics}]`, data });
  } catch (e) {
    try {
      const model = await db.AiModel.findByPk(req.params.id);
      if (model) {
        const url = db.AiModel.resolveEndpoint(model.endpoint, model.provider);
        const diagnostics = `provider=${model.provider || 'openai'}, endpoint=${url}, model=${model.model}`;
        return res.json({ code: 500, msg: `${e.message} [${diagnostics}]` });
      }
    } catch {}
    res.json({ code: 500, msg: e.message });
  }
};

exports.listKeys = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const keys = await db.AiApiKey.findAll({
      order: [['id', 'DESC']],
    });
    const result = keys.map((k) => {
      const obj = k.toJSON();
      const usageDate = obj.last_used_at ? new Date(obj.last_used_at).toISOString().slice(0, 10) : null;
      if (usageDate !== today) obj.usage_count = 0;
      obj.plain_key = db.AiApiKey.decryptPlainKey(obj.plain_key_encrypted);
      obj.plain_key_available = !!obj.plain_key;
      delete obj.plain_key_encrypted;
      return obj;
    });
    res.json({ code: 200, data: result });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.createKey = async (req, res) => {
  try {
    const crypto = require('crypto');
    const plainKey = db.AiApiKey.generateKey();
    const keyHash = crypto.createHash('sha256').update(plainKey).digest('hex');
    const keyPrefix = plainKey.substring(0, 8) + '...';
    const record = await db.AiApiKey.create({
      name: req.body.name,
      key_hash: keyHash,
      key_prefix: keyPrefix,
      plain_key_encrypted: db.AiApiKey.encryptPlainKey(plainKey),
      allowed_models: req.body.allowed_models || null,
      rate_limit_per_day: req.body.rate_limit_per_day || 100,
      total_limit: req.body.total_limit || 0,
      expires_at: req.body.expires_at || null,
      remark: req.body.remark || '',
      is_active: req.body.is_active !== undefined ? req.body.is_active : 1,
    });
    await log('admin', `Create AI API key: ${req.body.name}`, { req });
    res.json({ code: 200, msg: 'Created successfully', data: { ...record.toJSON(), plain_key: plainKey } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.updateKey = async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.key_hash;
    delete data.key_prefix;
    delete data.usage_count;
    delete data.last_used_at;
    await db.AiApiKey.update(data, { where: { id: req.params.id } });
    await log('admin', `Update AI API key ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: 'Updated successfully' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.removeKey = async (req, res) => {
  try {
    await db.AiApiKey.destroy({ where: { id: req.params.id } });
    await log('admin', `Delete AI API key ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: 'Deleted successfully' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getInternalConfig = async (req, res) => {
  try {
    const config = await getStoredInternalConfig();
    res.json({ code: 200, data: config });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.updateInternalConfig = async (req, res) => {
  try {
    const config = normalizeInternalConfig(req.body);
    await db.SiteConfig.upsert({
      key: INTERNAL_AI_CONFIG_KEY,
      value: JSON.stringify(config),
    });
    await log('admin', 'Update internal AI config', { req });
    res.json({ code: 200, msg: 'Updated successfully', data: config });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
