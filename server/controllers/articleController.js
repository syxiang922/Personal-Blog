const db = require('../models');
const { Op } = require('sequelize');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, category, keyword } = req.query;
    const where = { is_published: 1 };
    if (category) where.category = category;
    if (keyword) where.title = { [Op.like]: `%${keyword}%` };

    const { count, rows } = await db.Article.findAndCountAll({
      where, order: [['sort_order', 'DESC'], ['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
      attributes: { exclude: ['content'] },
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.detail = async (req, res) => {
  try {
    const article = await db.Article.findByPk(req.params.id);
    if (!article) return res.json({ code: 404, msg: '文章不存在' });
    await article.increment('view_count');
    res.json({ code: 200, data: article });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const article = await db.Article.create(req.body);
    await log('admin', `创建文章: ${article.title}`, { req });
    res.json({ code: 200, msg: '创建成功', data: article });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    await db.Article.update(req.body, { where: { id: req.params.id } });
    await log('admin', `更新文章ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Article.destroy({ where: { id: req.params.id } });
    await log('admin', `删除文章ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminList = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, is_published } = req.query;
    const where = {};
    if (is_published !== undefined) where.is_published = is_published;

    const { count, rows } = await db.Article.findAndCountAll({
      where, order: [['sort_order', 'DESC'], ['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
