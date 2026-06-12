const db = require('../models');
const { Op } = require('sequelize');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const where = { is_published: 1, is_active: 1 };

    const { count, rows } = await db.Api.findAndCountAll({
      where, order: [['sort_order', 'DESC'], ['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.detail = async (req, res) => {
  try {
    const api = await db.Api.findOne({ where: { id: req.params.id, is_published: 1 } });
    if (!api) return res.json({ code: 404, msg: '接口不存在' });
    res.json({ code: 200, data: api });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const api = await db.Api.create(req.body);
    await log('admin', `创建接口: ${api.name}`, { req });
    res.json({ code: 200, msg: '创建成功', data: api });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    await db.Api.update(req.body, { where: { id: req.params.id } });
    await log('admin', `更新接口ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Api.destroy({ where: { id: req.params.id } });
    await log('admin', `删除接口ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminList = async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const { count, rows } = await db.Api.findAndCountAll({
      order: [['sort_order', 'DESC'], ['createdAt', 'DESC']],
      limit: +pageSize, offset: (page - 1) * pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.toggleActive = async (req, res) => {
  try {
    const api = await db.Api.findByPk(req.params.id);
    if (!api) return res.json({ code: 404, msg: '接口不存在' });
    await api.update({ is_active: !api.is_active });
    await log('admin', `接口${api.is_active ? '上架' : '下架'}: ${api.name}`, { req });
    res.json({ code: 200, msg: api.is_active ? '已上架' : '已下架', data: api });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.togglePublish = async (req, res) => {
  try {
    const api = await db.Api.findByPk(req.params.id);
    if (!api) return res.json({ code: 404, msg: '接口不存在' });
    await api.update({ is_published: !api.is_published });
    await log('admin', `接口${api.is_published ? '发布' : '取消发布'}: ${api.name}`, { req });
    res.json({ code: 200, msg: api.is_published ? '已发布' : '已取消发布', data: api });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
