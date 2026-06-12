const db = require('../models');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const { count, rows } = await db.Member.findAndCountAll({
      order: [['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      include: [
        { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
        { model: db.Api, as: 'api', attributes: ['id', 'name'] },
      ],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const member = await db.Member.create(req.body);
    await log('admin', `创建会员ID: ${member.id}`, { req });
    res.json({ code: 200, msg: '创建成功', data: member });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    await db.Member.update(req.body, { where: { id: req.params.id } });
    await log('admin', `更新会员ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Member.destroy({ where: { id: req.params.id } });
    await log('admin', `删除会员ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
