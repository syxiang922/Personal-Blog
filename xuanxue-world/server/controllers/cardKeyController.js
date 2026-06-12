const db = require('../models');
const { log } = require('../services/logService');

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `NK-${seg()}-${seg()}`;
}

exports.generate = async (req, res) => {
  try {
    const { amount, count = 1 } = req.body;
    if (!amount) return res.json({ code: 400, msg: '请选择额度' });
    const validAmounts = [10, 50, 100, 500, 99999];
    if (!validAmounts.includes(amount)) return res.json({ code: 400, msg: '无效的额度类型' });
    const num = Math.min(Math.max(parseInt(count, 10) || 1, 1), 100);

    const cards = [];
    for (let i = 0; i < num; i++) {
      let code;
      let exists = true;
      while (exists) {
        code = generateCode();
        exists = !!(await db.CardKey.findOne({ where: { code } }));
      }
      cards.push({ code, amount });
    }

    await db.CardKey.bulkCreate(cards);
    await log('admin', `生成${num}张卡密(额度${amount})`, { req });
    res.json({ code: 200, msg: `成功生成${num}张卡密`, data: { count: num } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.listUnused = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, amount, is_copied, code } = req.query;
    const { Op } = require('sequelize');
    const where = { used: 0 };
    if (amount) where.amount = parseInt(amount, 10);
    if (is_copied !== undefined && is_copied !== '') where.is_copied = parseInt(is_copied, 10);
    if (code) where.code = { [Op.like]: `%${code}%` };
    const { count, rows } = await db.CardKey.findAndCountAll({
      where,
      order: [['id', 'DESC']],
      offset: (page - 1) * pageSize,
      limit: +pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.listUsed = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const { count, rows } = await db.CardKey.findAndCountAll({
      where: { used: 1 },
      include: [{ model: db.User, as: 'user', attributes: ['id', 'nickname', 'username'] }],
      order: [['used_at', 'DESC']],
      offset: (page - 1) * pageSize,
      limit: +pageSize,
    });
    res.json({ code: 200, data: { list: rows, total: count } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.markCopied = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !ids.length) return res.json({ code: 400, msg: '请选择卡密' });
    await db.CardKey.update({ is_copied: 1 }, { where: { id: ids, used: 0 } });
    res.json({ code: 200, msg: '标记成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.deleteUnused = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !ids.length) return res.json({ code: 400, msg: '请选择卡密' });
    await db.CardKey.destroy({ where: { id: ids, used: 0 } });
    await log('admin', `删除${ids.length}张未使用卡密`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.redeem = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.json({ code: 400, msg: '请输入卡密' });
    const card = await db.CardKey.findOne({ where: { code: code.trim().toUpperCase() } });
    if (!card) return res.json({ code: 400, msg: '卡密不存在' });
    if (card.used) return res.json({ code: 400, msg: '该卡密已被使用' });

    const user = await db.User.findByPk(req.user.id);
    if (!user) return res.json({ code: 404, msg: '用户不存在' });

    await card.update({ used: 1, used_by: user.id, used_at: new Date() });

    const chartLimit = (user.xuanxue_daily_chart_limit || 0) + card.amount;
    const followupLimit = (user.xuanxue_daily_followup_limit || 0) + card.amount;
    await user.update({
      xuanxue_daily_chart_limit: chartLimit,
      xuanxue_daily_followup_limit: followupLimit,
    });

    await log('admin', `用户${user.nickname}兑换卡密(额度+${card.amount})`, { req });
    res.json({
      code: 200,
      msg: `兑换成功，额度 +${card.amount}`,
      data: { amount: card.amount, chartLimit, followupLimit },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};