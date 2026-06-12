const bcrypt = require('bcryptjs');
const db = require('../models');
const { log } = require('../services/logService');
const { getQuotaSnapshot } = require('../services/xuanxueQuotaService');

function normalizeLimit(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

function normalizeOptionalText(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text || null;
}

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
      limit: Number(pageSize),
    });

    const list = await Promise.all(rows.map(async row => {
      const quota = await getQuotaSnapshot(row.id, row);
      return {
        ...row.toJSON(),
        xuanxue_chart_used_total: quota.chartUsed,
        xuanxue_followup_used_total: quota.followupUsed,
        xuanxue_chart_used_today: quota.chartUsed,
        xuanxue_followup_used_today: quota.followupUsed,
        invite_code: row.invite_code,
        invited_by: row.invited_by,
        shared_limit: quota.sharedLimit,
        total_used: quota.totalUsed,
      };
    }));

    res.json({ code: 200, data: { list, total: count } });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.detail = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role', attributes: ['id', 'name', 'display_name', 'permissions'] }],
    });

    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const quota = await getQuotaSnapshot(user.id, user);
    res.json({
      code: 200,
      data: {
        ...user.toJSON(),
        xuanxue_chart_used_total: quota.chartUsed,
        xuanxue_followup_used_total: quota.followupUsed,
        xuanxue_chart_used_today: quota.chartUsed,
        xuanxue_followup_used_today: quota.followupUsed,
        invite_code: user.invite_code,
        invited_by: user.invited_by,
      },
    });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      username,
      nickname,
      password,
      phone,
      email,
      role_id,
      status,
      xuanxue_daily_chart_limit,
      xuanxue_daily_followup_limit,
    } = req.body;

    const normalizedUsername = normalizeOptionalText(username);
    const normalizedNickname = normalizeOptionalText(nickname);
    const normalizedPhone = normalizeOptionalText(phone);
    const normalizedEmail = normalizeOptionalText(email);

    if (!normalizedNickname || !password) {
      return res.json({ code: 400, msg: '昵称和密码不能为空' });
    }

    if (normalizedUsername) {
      const exists = await db.User.findOne({ where: { username: normalizedUsername } });
      if (exists) return res.json({ code: 400, msg: '用户名已存在' });
    }

    if (normalizedPhone) {
      const exists = await db.User.findOne({ where: { phone: normalizedPhone } });
      if (exists) return res.json({ code: 400, msg: '手机号已存在' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await db.User.create({
      username: normalizedUsername,
      nickname: normalizedNickname,
      password: hashed,
      phone: normalizedPhone,
      email: normalizedEmail,
      role_id: role_id || null,
      status: status ?? 1,
      xuanxue_daily_chart_limit: normalizeLimit(xuanxue_daily_chart_limit ?? 2),
      xuanxue_daily_followup_limit: normalizeLimit(xuanxue_daily_followup_limit ?? 2),
    });

    await log('admin', `创建账号: ${normalizedNickname}`, { req });
    res.json({ code: 200, msg: '创建成功', data: { id: user.id, nickname: user.nickname } });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.json({ code: 400, msg: '用户名或手机号已存在' });
    }
    res.json({ code: 500, msg: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const {
      username,
      nickname,
      phone,
      email,
      role_id,
      status,
      xuanxue_daily_chart_limit,
      xuanxue_daily_followup_limit,
    } = req.body;

    const normalizedUsername = normalizeOptionalText(username);
    const normalizedNickname = normalizeOptionalText(nickname);
    const normalizedPhone = normalizeOptionalText(phone);
    const normalizedEmail = normalizeOptionalText(email);

    if (!normalizedNickname) {
      return res.json({ code: 400, msg: '昵称不能为空' });
    }

    if (normalizedUsername && normalizedUsername !== user.username) {
      const exists = await db.User.findOne({ where: { username: normalizedUsername } });
      if (exists) return res.json({ code: 400, msg: '用户名已存在' });
    }

    if (normalizedPhone && normalizedPhone !== user.phone) {
      const exists = await db.User.findOne({ where: { phone: normalizedPhone } });
      if (exists) return res.json({ code: 400, msg: '手机号已存在' });
    }

    await user.update({
      username: normalizedUsername,
      nickname: normalizedNickname,
      phone: normalizedPhone,
      email: normalizedEmail,
      role_id,
      status,
      xuanxue_daily_chart_limit: normalizeLimit(xuanxue_daily_chart_limit),
      xuanxue_daily_followup_limit: normalizeLimit(xuanxue_daily_followup_limit),
    });

    await log('admin', `更新账号: ${normalizedNickname}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.json({ code: 400, msg: '用户名或手机号已存在' });
    }
    res.json({ code: 500, msg: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i += 1) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    await user.update({ password: await bcrypt.hash(password, 10) });
    await log('admin', `重置密码: ${user.nickname}`, { req });
    res.json({ code: 200, msg: '密码重置成功', data: { password } });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const role = await db.Role.findByPk(user.role_id);
    if (role && role.name === 'super_admin') {
      return res.json({ code: 400, msg: '超级管理员不可删除' });
    }

    await user.destroy();
    await log('admin', `删除账号: ${user.nickname}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};
