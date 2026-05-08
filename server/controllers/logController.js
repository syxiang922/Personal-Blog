const db = require('../models');
const { Op } = require('sequelize');

const VALID_TYPES = ['api', 'xuanxue', 'admin', 'external'];

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, type } = req.query;
    const where = {};
    if (type && VALID_TYPES.includes(type)) where.type = type;

    const { count, rows } = await db.ApiLog.findAndCountAll({
      where, order: [['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      include: [
        { model: db.Api, as: 'api', attributes: ['id', 'name', 'slug'] },
        { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
      ],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.stats = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const total = await db.ApiLog.count();
    const todayCount = await db.ApiLog.count({ where: { createdAt: { [Op.gte]: today } } });

    const typeStats = await db.ApiLog.findAll({
      attributes: ['type', [db.sequelize.fn('COUNT', '*'), 'count']],
      group: ['type'],
      order: [[db.sequelize.literal('count'), 'DESC']],
      raw: true,
    });

    res.json({ code: 200, data: { total, today: todayCount, typeStats } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.listByType = async (req, res) => {
  try {
    const { type } = req.params;
    if (!VALID_TYPES.includes(type)) return res.json({ code: 400, msg: '无效日志类型' });

    const { page = 1, pageSize = 20 } = req.query;
    const { count, rows } = await db.ApiLog.findAndCountAll({
      where: { type }, order: [['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      include: [
        { model: db.Api, as: 'api', attributes: ['id', 'name', 'slug'] },
        { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
      ],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.statsByType = async (req, res) => {
  try {
    const { type } = req.params;
    if (!VALID_TYPES.includes(type)) return res.json({ code: 400, msg: '无效日志类型' });

    const today = new Date().toISOString().slice(0, 10);
    const total = await db.ApiLog.count({ where: { type } });
    const todayCount = await db.ApiLog.count({ where: { type, createdAt: { [Op.gte]: today } } });

    res.json({ code: 200, data: { total, today: todayCount, type } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
