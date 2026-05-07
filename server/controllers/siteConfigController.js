const db = require('../models');
const { log } = require('../services/logService');

exports.get = async (req, res) => {
  try {
    const config = await db.SiteConfig.findOne({ where: { key: req.params.key } });
    res.json({ code: 200, data: config ? config.value : '' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    const configs = await db.SiteConfig.findAll();
    const data = {};
    configs.forEach(c => data[c.key] = c.value);
    res.json({ code: 200, data });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.set = async (req, res) => {
  try {
    const body = req.body;
    if (body.key && body.value !== undefined) {
      await db.SiteConfig.upsert({ key: body.key, value: body.value });
    } else {
      for (const [key, value] of Object.entries(body)) {
        if (value !== undefined) {
          await db.SiteConfig.upsert({ key, value: String(value) });
        }
      }
    }
    await log('admin', `更新站点配置: ${body.key || Object.keys(body).join(',')}`, { req });
    res.json({ code: 200, msg: '保存成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
