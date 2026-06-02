const db = require('../models');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const models = await db.AiModel.findAll({
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    const result = models.map(m => {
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
    const data = { ...req.body };
    if (data.api_key) {
      data.api_key_encrypted = db.AiModel.encryptKey(data.api_key);
      delete data.api_key;
    }
    const model = await db.AiModel.create(data);
    if (data.is_default) {
      await db.AiModel.update({ is_default: 0 }, { where: { id: { [db.Sequelize.Op.ne]: model.id } } });
    }
    await log('admin', `创建AI模型: ${data.name}`, { req });
    res.json({ code: 200, msg: '创建成功', data: model });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.api_key) {
      data.api_key_encrypted = db.AiModel.encryptKey(data.api_key);
      delete data.api_key;
    } else {
      delete data.api_key;
    }
    await db.AiModel.update(data, { where: { id: req.params.id } });
    if (data.is_default) {
      await db.AiModel.update({ is_default: 0 }, { where: { id: { [db.Sequelize.Op.ne]: req.params.id } } });
    }
    await log('admin', `更新AI模型ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.AiModel.destroy({ where: { id: req.params.id } });
    await log('admin', `删除AI模型ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.test = async (req, res) => {
  try {
    const model = await db.AiModel.findByPk(req.params.id);
    if (!model) return res.json({ code: 404, msg: '模型不存在' });
    const apiKey = db.AiModel.decryptKey(model.api_key_encrypted);
    const fetch = globalThis.fetch || require('node-fetch');
    const isAnthropic = model.provider === 'anthropic' || model.endpoint.includes('/anthropic');
    const url = db.AiModel.resolveEndpoint(model.endpoint, model.provider);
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
          model: model.model, max_tokens: 100,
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
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model.model, max_tokens: 100,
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
      return res.json({ code: 500, msg: `HTTP ${resp.status}: ${text.substring(0, 200)}` });
    }
    const data = await resp.json();
    res.json({ code: 200, msg: '连接成功', data });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.listKeys = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const keys = await db.AiApiKey.findAll({
      order: [['id', 'DESC']],
    });
    const result = keys.map(k => {
      const obj = k.toJSON();
      const usageDate = obj.last_used_at ? new Date(obj.last_used_at).toISOString().slice(0, 10) : null;
      if (usageDate !== today) obj.usage_count = 0;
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
      allowed_models: req.body.allowed_models || null,
      rate_limit_per_day: req.body.rate_limit_per_day || 100,
      total_limit: req.body.total_limit || 0,
      expires_at: req.body.expires_at || null,
      remark: req.body.remark || '',
      is_active: req.body.is_active !== undefined ? req.body.is_active : 1,
    });
    await log('admin', `创建AI API密钥: ${req.body.name}`, { req });
    res.json({ code: 200, msg: '创建成功', data: { ...record.toJSON(), plain_key: plainKey } });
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
    await log('admin', `更新AI API密钥ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.removeKey = async (req, res) => {
  try {
    await db.AiApiKey.destroy({ where: { id: req.params.id } });
    await log('admin', `删除AI API密钥ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
