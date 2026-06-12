const db = require('../models');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const { target_id, target_type, page = 1, pageSize = 20 } = req.query;
    const where = { status: 1 };
    if (target_id) where.target_id = target_id;
    if (target_type) where.target_type = target_type;

    const { count, rows } = await db.Comment.findAndCountAll({
      where, order: [['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      include: [{ model: db.User, as: 'user', attributes: ['id', 'nickname', 'avatar'] }],
    });
    res.json({ code: 200, data: { list: rows, total: count } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { target_id, target_type, content, parent_id } = req.body;
    const comment = await db.Comment.create({
      user_id: req.user.id, target_id, target_type, content, parent_id: parent_id || null,
    });
    await log('admin', `评论${target_type}ID:${target_id}`, { req });
    res.json({ code: 200, msg: '评论成功', data: comment });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.reply = async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await db.Comment.findByPk(req.params.id);
    if (!comment) return res.json({ code: 404, msg: '评论不存在' });

    const reply = await db.Comment.create({
      user_id: req.user.id, target_id: comment.target_id, target_type: comment.target_type,
      content, parent_id: comment.id, is_reply: 1,
    });
    await log('admin', `回复评论ID:${comment.id}`, { req });
    res.json({ code: 200, msg: '回复成功', data: reply });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Comment.update({ status: 0 }, { where: { id: req.params.id } });
    await log('admin', `删除评论ID:${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminList = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, target_type } = req.query;
    const where = {};
    if (target_type) where.target_type = target_type;

    const { count, rows } = await db.Comment.findAndCountAll({
      where, order: [['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      include: [{ model: db.User, as: 'user', attributes: ['id', 'nickname', 'avatar'] }],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
