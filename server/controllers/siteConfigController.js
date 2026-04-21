const db = require('../models');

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
    const { key, value } = req.body;
    await db.SiteConfig.upsert({ key, value });
    res.json({ code: 200, msg: '保存成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
