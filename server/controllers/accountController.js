const bcrypt = require('bcryptjs');
const db = require('../models');
const { log } = require('../services/logService');

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 15, search = '' } = req.query;
    const where = {};
    if (search) {
      const { Op } = require('sequelize');
      where[Op.or] = [
        { nickname: { [Op.like]: `%${search}%` } },
        { username: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }
    const { count, rows } = await db.User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role', attributes: ['id', 'name', 'display_name'] }],
      order: [['id', 'ASC']],
      offset: (page - 1) * pageSize,
      limit: +pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.detail = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role', attributes: ['id', 'name', 'display_name', 'permissions'] }],
    });
    if (!user) return res.json({ code: 404, msg: '用户不存在' });
    res.json({ code: 200, data: user });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { username, nickname, password, phone, email, role_id, status } = req.body;
    if (!nickname || !password) return res.json({ code: 400, msg: '昵称和密码不能为空' });
    if (username) {
      const exists = await db.User.findOne({ where: { username } });
      if (exists) return res.json({ code: 400, msg: '用户名已存在' });
    }
    if (phone) {
      const exists = await db.User.findOne({ where: { phone } });
      if (exists) return res.json({ code: 400, msg: '手机号已存在' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await db.User.create({ username, nickname, password: hashed, phone, email, role_id: role_id || null, status: status ?? 1 });
    await log('admin', `创建账号: ${nickname}`, { req });
    res.json({ code: 200, msg: '创建成功', data: { id: user.id, nickname: user.nickname } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });
    const { username, nickname, phone, email, role_id, status } = req.body;
    if (username && username !== user.username) {
      const exists = await db.User.findOne({ where: { username } });
      if (exists) return res.json({ code: 400, msg: '用户名已存在' });
    }
    if (phone && phone !== user.phone) {
      const exists = await db.User.findOne({ where: { phone } });
      if (exists) return res.json({ code: 400, msg: '手机号已存在' });
    }
    await user.update({ username, nickname, phone, email, role_id, status });
    await log('admin', `更新账号: ${nickname || user.nickname}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    await user.update({ password: await bcrypt.hash(password, 10) });
    await log('admin', `重置密码: ${user.nickname}`, { req });
    res.json({ code: 200, msg: '密码重置成功', data: { password } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });
    const role = await db.Role.findByPk(user.role_id);
    if (role && role.name === 'super_admin') return res.json({ code: 400, msg: '超级管理员不可删除' });
    await user.destroy();
    await log('admin', `删除账号: ${user.nickname}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
