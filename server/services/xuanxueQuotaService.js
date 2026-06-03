const { Op } = require('sequelize');
const db = require('../models');
const { log } = require('./logService');

const XUANXUE_CONTEXTS = ['bazi', 'bazi_interpretation', 'ziwei', 'meihua', 'liuyao'];
const USAGE_TYPE_MAP = {
  chart: 'xuanxue_chart',
  followup: 'xuanxue_followup',
};

function normalizeLimit(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

async function countUsage(userId, type) {
  if (!userId) return 0;
  const usageType = USAGE_TYPE_MAP[type];
  if (!usageType) return 0;
  return db.ApiLog.count({
    where: {
      user_id: userId,
      type: usageType,
    },
  });
}

async function getQuotaSnapshot(userId, userRecord = null) {
  if (!userId) {
    return {
      chartLimit: 0,
      followupLimit: 0,
      chartUsed: 0,
      followupUsed: 0,
    };
  }

  const user = userRecord || await db.User.findByPk(userId);
  if (!user) {
    return {
      chartLimit: 0,
      followupLimit: 0,
      chartUsed: 0,
      followupUsed: 0,
    };
  }

  const [chartUsed, followupUsed] = await Promise.all([
    countUsage(userId, 'chart'),
    countUsage(userId, 'followup'),
  ]);

  return {
    chartLimit: normalizeLimit(user.xuanxue_daily_chart_limit),
    followupLimit: normalizeLimit(user.xuanxue_daily_followup_limit),
    chartUsed,
    followupUsed,
  };
}

async function assertQuota(userRecord, type) {
  if (!userRecord?.id) return;

  const snapshot = await getQuotaSnapshot(userRecord.id, userRecord);
  const limit = type === 'chart' ? snapshot.chartLimit : snapshot.followupLimit;
  const used = type === 'chart' ? snapshot.chartUsed : snapshot.followupUsed;

  if (limit > 0 && used >= limit) {
    const error = new Error('您的额度积分用完啦，如需使用，还请充值哦');
    error.statusCode = 429;
    throw error;
  }
}

async function recordUsage(req, type, detail) {
  const usageType = USAGE_TYPE_MAP[type];
  if (!req?.user?.id || !usageType) return;
  await log(usageType, detail, { req });
}

function isXuanxueContext(contextType) {
  return XUANXUE_CONTEXTS.includes(contextType);
}

module.exports = {
  assertQuota,
  countUsage,
  getQuotaSnapshot,
  isXuanxueContext,
  recordUsage,
};
