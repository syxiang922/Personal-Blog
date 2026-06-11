const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const config = require('../config');
const db = require('../models');
const { getUserPermissions } = require('../middleware/permission');
const { log } = require('../services/logService');
const { verifyCode } = require('../services/emailService');

exports.register = async (req, res) => {
  try {
    const { email, password, nickname, code } = req.body;
    if (!email || !password || !nickname) {
      return res.json({ code: 400, msg: '参数不完整' });
    }
    if (!code) {
      return res.json({ code: 400, msg: '请输入邮箱验证码' });
    }

    const codeResult = await verifyCode(email, code);
    if (!codeResult.valid) {
      const msgs = {
        no_record: '验证码不存在，请重新获取',
        code_mismatch: '验证码错误，请检查后重试',
        expired: '验证码已过期，请重新获取',
      };
      return res.json({ code: 400, msg: msgs[codeResult.reason] || '验证码错误或已过期' });
    }

    const exists = await db.User.findOne({ where: { [Op.or]: [{ email }, { nickname }] } });
    if (exists) {
      if (exists.email === email) return res.json({ code: 400, msg: '该邮箱已注册' });
      return res.json({ code: 400, msg: '该昵称已被使用' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await db.User.create({
      email,
      password: hashed,
      nickname,
      xuanxue_daily_chart_limit: 2,
      xuanxue_daily_followup_limit: 2,
    });

    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
    await log('admin', `用户注册: ${nickname}`, { req, userId: user.id });

    res.json({
      code: 200,
      msg: '注册成功',
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
        },
      },
    });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { account, password } = req.body;
    if (!account || !password) {
      return res.json({ code: 400, msg: '参数不完整' });
    }

    const user = await db.User.findOne({
      where: { [Op.or]: [{ username: account }, { email: account }, { phone: account }] },
      include: [{ model: db.Role, as: 'role' }],
    });

    if (!user) {
      await log('admin', `登录失败-用户不存在: ${account}`, { req });
      return res.json({ code: 400, msg: '用户不存在' });
    }

    if (!user.status) {
      await log('admin', `登录失败-账号已禁用: ${user.nickname}`, { req, userId: user.id });
      return res.json({ code: 400, msg: '账号已被禁用' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await log('admin', `登录失败-密码错误: ${user.nickname}`, { req, userId: user.id });
      return res.json({ code: 400, msg: '密码错误' });
    }

    const permissions = await getUserPermissions(user);
    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

    await log('admin', `用户登录: ${user.nickname}`, { req, userId: user.id });

    res.json({
      code: 200,
      msg: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          role_id: user.role_id,
          role: user.role ? { id: user.role.id, name: user.role.name, display_name: user.role.display_name } : null,
          permissions,
        },
      },
    });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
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
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const { nickname, avatar } = req.body;
    if (nickname) user.nickname = nickname;
    if (avatar !== undefined) user.avatar = avatar;
    await user.save();

    const updated = await db.User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role' }],
    });
    const permissions = await getUserPermissions(updated);
    const data = updated.toJSON();
    data.permissions = permissions;
    res.json({ code: 200, msg: '更新成功', data });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.json({ code: 400, msg: '请输入旧密码和新密码' });
    }
    if (newPassword.length < 6) {
      return res.json({ code: 400, msg: '新密码至少 6 位' });
    }

    const user = await db.User.findByPk(req.user.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    const valid = await bcrypt.compare(oldPassword, user.password);
    if (!valid) {
      return res.json({ code: 400, msg: '旧密码错误' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await log('admin', `修改密码: ${user.nickname}`, { req });
    res.json({ code: 200, msg: '密码修改成功' });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};

exports.resetPasswordByCode = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.json({ code: 400, msg: '参数不完整' });
    }
    if (newPassword.length < 6) {
      return res.json({ code: 400, msg: '新密码至少 6 位' });
    }

    const user = await db.User.findOne({ where: { email } });
    if (!user) {
      return res.json({ code: 400, msg: '该邮箱未注册' });
    }

    const codeResult = await verifyCode(email, code);
    if (!codeResult.valid) {
      const msgs = {
        no_record: '验证码不存在，请重新获取',
        code_mismatch: '验证码错误，请检查后重试',
        expired: '验证码已过期，请重新获取',
      };
      return res.json({ code: 400, msg: msgs[codeResult.reason] || '验证码错误或已过期' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await log('admin', `通过验证码重置密码: ${user.nickname}`, { req, userId: user.id });
    res.json({ code: 200, msg: '密码重置成功' });
  } catch (error) {
    res.json({ code: 500, msg: error.message });
  }
};
