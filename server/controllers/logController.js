const db = require('../models');

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, api_id } = req.query;
    const where = {};
    if (api_id) where.api_id = api_id;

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
    const todayCount = await db.ApiLog.count({ where: { createdAt: { [require('sequelize').Op.gte]: today } } });
    res.json({ code: 200, data: { total, today: todayCount } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
