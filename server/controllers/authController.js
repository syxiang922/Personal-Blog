const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../models');
const { getUserPermissions } = require('../middleware/permission');
const { log } = require('../services/logService');

exports.register = async (req, res) => {
  try {
    const { phone, password, nickname, code } = req.body;
    if (!phone || !password || !nickname) return res.json({ code: 400, msg: '参数不完整' });

    const exists = await db.User.findOne({ where: { phone } });
    if (exists) return res.json({ code: 400, msg: '手机号已注册' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await db.User.create({ phone, password: hashed, nickname });
    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

    await log('admin', `用户注册: ${nickname}`, { req: { ...req, user: { id: user.id } } });

    res.json({ code: 200, msg: '注册成功', data: { token, user: { id: user.id, nickname: user.nickname, avatar: user.avatar } } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { phone, password, username } = req.body;
    if ((!phone && !username) || !password) return res.json({ code: 400, msg: '参数不完整' });

    const { Op } = require('sequelize');
    const where = phone
      ? { phone }
      : { [Op.or]: [{ username }, { phone: username }] };
    const user = await db.User.findOne({ where, include: [{ model: db.Role, as: 'role' }] });
    if (!user) {
      await log('admin', `登录失败-用户不存在: ${phone || username}`, { req });
      return res.json({ code: 400, msg: '用户不存在' });
    }
    if (!user.status) {
      await log('admin', `登录失败-账号已禁用: ${user.nickname}`, { req: { ...req, user: { id: user.id } } });
      return res.json({ code: 400, msg: '账号已被禁用' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await log('admin', `登录失败-密码错误: ${user.nickname}`, { req: { ...req, user: { id: user.id } } });
      return res.json({ code: 400, msg: '密码错误' });
    }

    const permissions = await getUserPermissions(user);
    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

    await log('admin', `用户登录: ${user.nickname}`, { req: { ...req, user: { id: user.id } } });

    res.json({
      code: 200, msg: '登录成功', data: {
        token, user: {
          id: user.id, nickname: user.nickname, avatar: user.avatar,
          role_id: user.role_id, role: user.role ? { id: user.role.id, name: user.role.name, display_name: user.role.display_name } : null,
          permissions,
        }
      }
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role' }],
    });
    const permissions = await getUserPermissions(user);
    const data = user.toJSON();
    data.permissions = permissions;
    res.json({ code: 200, data });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
