const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const config = require('../config');
const db = require('../models');
const { getUserPermissions } = require('../middleware/permission');
const { log } = require('../services/logService');
const { verifyCode } = require('../services/emailService');

function error(res, msg, code = 400) {
  return res.json({ code, msg });
}

function getRequestIp(req) {
  return String(req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress || '').split(',')[0].trim();
}

async function evaluateInviteReward({ inviter, requestIp }) {
  const reasons = [];
  if (!inviter) return { allowed: false, reasons };

  const ip = String(requestIp || '').trim();
  if (ip && inviter.register_ip && inviter.register_ip === ip) {
    reasons.push('same_ip_as_inviter');
  }

  if (ip) {
    const [sameIpInviteCount, recentIpRegisterCount] = await Promise.all([
      db.User.count({ where: { invited_by: inviter.id, register_ip: ip } }),
      db.User.count({
        where: {
          register_ip: ip,
          createdAt: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    if (sameIpInviteCount > 0) reasons.push('repeat_invite_same_ip');
    if (recentIpRegisterCount >= 3) reasons.push('too_many_accounts_same_ip_24h');
  }

  return { allowed: reasons.length === 0, reasons };
}

function formatInviteRiskReasons(reasons = []) {
  const labels = {
    same_ip_as_inviter: '邀请人与被邀请人注册 IP 相同',
    repeat_invite_same_ip: '同一邀请人重复邀请同一 IP',
    too_many_accounts_same_ip_24h: '同一 IP 24 小时内注册账号过多',
  };
  return reasons.map(item => labels[item] || item).join('；');
}

async function generateInviteCode() {
  while (true) {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const exists = await db.User.findOne({ where: { invite_code: code } });
    if (!exists) return code;
  }
}

async function ensureInviteCode(user) {
  if (!user) return null;
  if (user.invite_code) return user.invite_code;
  const inviteCode = await generateInviteCode();
  await user.update({ invite_code: inviteCode });
  user.invite_code = inviteCode;
  return inviteCode;
}

async function buildLoginPayload(user) {
  await ensureInviteCode(user);
  const permissions = await getUserPermissions(user);
  return {
    token: jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn }),
    user: {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      role_id: user.role_id,
      role: user.role ? { id: user.role.id, name: user.role.name, display_name: user.role.display_name } : null,
      permissions,
      invite_code: user.invite_code,
      preferred_locale: user.preferred_locale,
    },
  };
}

exports.register = async (req, res) => {
  try {
    const { email, password, nickname, code, inviteCode, locale } = req.body;
    if (!email || !password || !nickname) return error(res, '参数不完整');
    if (!code) return error(res, '请输入邮箱验证码');

    const codeResult = await verifyCode(email, code);
    if (!codeResult.valid) {
      const msgs = {
        no_record: '验证码不存在，请重新获取',
        code_mismatch: '验证码错误，请检查后重试',
        expired: '验证码已过期，请重新获取',
      };
      return error(res, msgs[codeResult.reason] || '验证码无效');
    }

    const exists = await db.User.findOne({ where: { [Op.or]: [{ email }, { nickname }] } });
    if (exists) {
      if (exists.email === email) return error(res, '该邮箱已注册');
      return error(res, '该昵称已被使用');
    }

    let inviter = null;
    if (inviteCode) {
      inviter = await db.User.findOne({ where: { invite_code: String(inviteCode).trim().toUpperCase() } });
      if (!inviter) return error(res, '邀请码无效，请检查后重试');
    }

    const hashed = await bcrypt.hash(password, 10);
    const registerIp = getRequestIp(req);
    const registerUserAgent = String(req.headers['user-agent'] || '').slice(0, 500);
    const user = await db.User.create({
      email,
      password: hashed,
      nickname,
      invited_by: inviter?.id || null,
      register_ip: registerIp || null,
      register_user_agent: registerUserAgent || null,
      preferred_locale: locale || 'zh-CN',
      xuanxue_daily_chart_limit: 2,
      xuanxue_daily_followup_limit: 2,
    });

    await ensureInviteCode(user);

    if (inviter) {
      const inviteCheck = await evaluateInviteReward({ inviter, requestIp: registerIp });
      if (inviteCheck.allowed) {
        await inviter.update({
          xuanxue_daily_chart_limit: Number(inviter.xuanxue_daily_chart_limit || 0) + config.invite.chartBonus,
          xuanxue_daily_followup_limit: Number(inviter.xuanxue_daily_followup_limit || 0) + config.invite.followupBonus,
        });
        await user.update({
          xuanxue_daily_chart_limit: Number(user.xuanxue_daily_chart_limit || 0) + config.invite.chartBonus,
          xuanxue_daily_followup_limit: Number(user.xuanxue_daily_followup_limit || 0) + config.invite.followupBonus,
          invite_reward_status: 'granted',
          invite_reward_note: '奖励已发放',
          invite_reward_granted_at: new Date(),
        });
      } else {
        await user.update({
          invite_reward_status: 'blocked',
          invite_reward_note: formatInviteRiskReasons(inviteCheck.reasons),
        });
      }
    }

    await log('admin', `用户注册: ${nickname}`, { req, userId: user.id });
    const data = await buildLoginPayload(user);
    return res.json({ code: 200, msg: '注册成功', data });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { account, password } = req.body;
    if (!account || !password) return error(res, '参数不完整');

    const user = await db.User.findOne({
      where: { [Op.or]: [{ username: account }, { email: account }, { phone: account }] },
      include: [{ model: db.Role, as: 'role' }],
    });

    if (!user) {
      await log('admin', `登录失败，用户不存在: ${account}`, { req });
      return error(res, '用户不存在');
    }

    if (!user.status) {
      await log('admin', `登录失败，账号已禁用: ${user.nickname}`, { req, userId: user.id });
      return error(res, '账号已被禁用');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await log('admin', `登录失败，密码错误: ${user.nickname}`, { req, userId: user.id });
      return error(res, '密码错误');
    }

    await log('admin', `用户登录: ${user.nickname}`, { req, userId: user.id });
    const data = await buildLoginPayload(user);
    return res.json({ code: 200, msg: '登录成功', data });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role' }],
    });
    if (!user) return error(res, '用户不存在', 404);
    await ensureInviteCode(user);
    const permissions = await getUserPermissions(user);
    const data = user.toJSON();
    data.permissions = permissions;
    return res.json({ code: 200, data });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id);
    if (!user) return error(res, '用户不存在', 404);

    const { nickname, avatar, preferred_locale } = req.body;
    if (nickname) user.nickname = nickname;
    if (avatar !== undefined) user.avatar = avatar;
    if (preferred_locale) user.preferred_locale = preferred_locale;
    await user.save();

    const updated = await db.User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role' }],
    });
    await ensureInviteCode(updated);
    const permissions = await getUserPermissions(updated);
    const data = updated.toJSON();
    data.permissions = permissions;
    return res.json({ code: 200, msg: '更新成功', data });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return error(res, '请输入旧密码和新密码');
    if (newPassword.length < 6) return error(res, '新密码至少 6 位');

    const user = await db.User.findByPk(req.user.id);
    if (!user) return error(res, '用户不存在', 404);

    const valid = await bcrypt.compare(oldPassword, user.password);
    if (!valid) return error(res, '旧密码错误');

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await log('admin', `修改密码: ${user.nickname}`, { req, userId: user.id });
    return res.json({ code: 200, msg: '密码修改成功' });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.resetPasswordByCode = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) return error(res, '参数不完整');
    if (newPassword.length < 6) return error(res, '新密码至少 6 位');

    const user = await db.User.findOne({ where: { email } });
    if (!user) return error(res, '该邮箱未注册');

    const codeResult = await verifyCode(email, code);
    if (!codeResult.valid) {
      const msgs = {
        no_record: '验证码不存在，请重新获取',
        code_mismatch: '验证码错误，请检查后重试',
        expired: '验证码已过期，请重新获取',
      };
      return error(res, msgs[codeResult.reason] || '验证码无效');
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await log('admin', `验证码重置密码: ${user.nickname}`, { req, userId: user.id });
    return res.json({ code: 200, msg: '密码重置成功' });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.getInviteInfo = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id);
    if (!user) return error(res, '用户不存在', 404);

    const inviteCode = await ensureInviteCode(user);
    const invitedCount = await db.User.count({ where: { invited_by: user.id } });

    return res.json({
      code: 200,
      data: {
        inviteCode,
        inviteUrl: `/register?invite=${inviteCode}`,
        invitedCount,
        reward: {
          chartBonus: config.invite.chartBonus,
          followupBonus: config.invite.followupBonus,
        },
      },
    });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};

exports.getInviteStats = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, status = '', keyword = '' } = req.query;
    const where = { invited_by: { [Op.ne]: null } };

    if (status) where.invite_reward_status = status;
    if (keyword) {
      where[Op.or] = [
        { nickname: { [Op.like]: `%${keyword}%` } },
        { email: { [Op.like]: `%${keyword}%` } },
      ];
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [totalInvites, rewardedInvites, blockedInvites, todayInvites, details] = await Promise.all([
      db.User.count({ where: { invited_by: { [Op.ne]: null } } }),
      db.User.count({ where: { invited_by: { [Op.ne]: null }, invite_reward_status: 'granted' } }),
      db.User.count({ where: { invited_by: { [Op.ne]: null }, invite_reward_status: 'blocked' } }),
      db.User.count({ where: { invited_by: { [Op.ne]: null }, createdAt: { [Op.gte]: todayStart } } }),
      db.User.findAndCountAll({
        where,
        include: [
          {
            model: db.User,
            as: 'inviter',
            attributes: ['id', 'nickname', 'email', 'invite_code'],
          },
        ],
        order: [['createdAt', 'DESC']],
        offset: (Number(page) - 1) * Number(pageSize),
        limit: Number(pageSize),
      }),
    ]);

    res.json({
      code: 200,
      data: {
        summary: {
          totalInvites,
          rewardedInvites,
          blockedInvites,
          todayInvites,
          rewardChartBonus: rewardedInvites * config.invite.chartBonus,
          rewardFollowupBonus: rewardedInvites * config.invite.followupBonus,
        },
        list: details.rows,
        total: details.count,
        page: Number(page),
        pageSize: Number(pageSize),
      },
    });
  } catch (errorInstance) {
    return res.json({ code: 500, msg: errorInstance.message });
  }
};
