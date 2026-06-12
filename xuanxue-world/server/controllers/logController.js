const db = require('../models');
const { Op } = require('sequelize');

const VALID_TYPES = ['api', 'xuanxue', 'admin', 'external'];

function parseAiSession(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function buildXuanxueHistoryRecord(history) {
  const session = parseAiSession(history.ai_session);
  const displayMessages = Array.isArray(session?.displayMessages) ? session.displayMessages : [];
  const conversationRounds = [];
  let pendingRound = null;

  displayMessages.forEach(item => {
    const content = String(item?.content || '').trim();
    if (!content) return;

    if (item?.role === 'user') {
      if (pendingRound) {
        conversationRounds.push(pendingRound);
      }
      pendingRound = {
        index: conversationRounds.length + 1,
        question: content,
        answer: '',
      };
      return;
    }

    if (item?.role === 'assistant') {
      if (!pendingRound) {
        pendingRound = {
          index: conversationRounds.length + 1,
          question: '',
          answer: content,
        };
        conversationRounds.push(pendingRound);
        pendingRound = null;
        return;
      }

      if (!pendingRound.answer) {
        pendingRound.answer = content;
      } else {
        pendingRound.answer = `${pendingRound.answer}\n\n${content}`;
      }
    }
  });

  if (pendingRound) {
    conversationRounds.push(pendingRound);
  }

  const userMessages = displayMessages
    .filter(item => item?.role === 'user' && item.content)
    .map((item, index) => ({
      index: index + 1,
      content: String(item.content || '').trim(),
    }));
  const assistantMessages = displayMessages
    .filter(item => item?.role === 'assistant' && item.content)
    .map((item, index) => ({
      index: index + 1,
      content: String(item.content || '').trim(),
    }));
  const firstQuestion = userMessages[0]?.content || '';
  const hasChartQuestion = !!firstQuestion;
  const followupRecords = hasChartQuestion ? userMessages.slice(1) : userMessages;

  const isShichenInfer = session?.shichenResult ? true : false;

  return {
    id: history.id,
    type: 'xuanxue',
    detail: isShichenInfer ? `时辰反推: ${history.name || '匿名'}` : `八字排盘: ${history.name || '匿名'}`,
    createdAt: history.created_at,
    user: history.user ? { id: history.user.id, nickname: history.user.nickname } : null,
      xuanxueLog: {
        historyId: history.id,
        isShichenInfer,
        name: history.name || '',
      gender: history.gender || '',
      birthDate: `${history.solar_year}-${String(history.solar_month).padStart(2, '0')}-${String(history.solar_day).padStart(2, '0')}`,
      bazi: `${history.year_gan}${history.year_zhi} ${history.month_gan}${history.month_zhi} ${history.day_gan}${history.day_zhi} ${history.hour_gan}${history.hour_zhi}`,
      chartRecord: {
        question: hasChartQuestion ? firstQuestion : '',
        createdAt: history.created_at,
      },
      followupRecords,
      aiGenerateRecords: assistantMessages,
      conversationRounds,
      followupCount: followupRecords.length,
      aiGenerateCount: assistantMessages.length,
      latestQuestion: userMessages[userMessages.length - 1]?.content || '',
      latestAnswer: assistantMessages[assistantMessages.length - 1]?.content || '',
      messageCount: displayMessages.length,
    },
  };
}

async function listXuanxueLogs(req, res) {
  const { page = 1, pageSize = 20, keyword, startDate, endDate } = req.query;
  const historyWhere = {};

  if (startDate || endDate) {
    historyWhere.created_at = {};
    if (startDate) historyWhere.created_at[Op.gte] = new Date(startDate);
    if (endDate) historyWhere.created_at[Op.lte] = new Date(`${endDate}T23:59:59.999`);
  }

  const rows = await db.BaziHistory.findAll({
    where: historyWhere,
    order: [['created_at', 'DESC']],
    include: [
      { model: db.User, as: 'user', attributes: ['id', 'nickname'], required: false },
    ],
  });

  const normalizedKeyword = String(keyword || '').trim().toLowerCase();
  const filtered = rows
    .map(buildXuanxueHistoryRecord)
    .filter(item => {
      if (!normalizedKeyword) return true;
      const source = [
        item.user?.nickname || '',
        item.detail || '',
        item.xuanxueLog?.name || '',
        item.xuanxueLog?.birthDate || '',
        item.xuanxueLog?.bazi || '',
        item.xuanxueLog?.latestQuestion || '',
        item.xuanxueLog?.latestAnswer || '',
        ...(item.xuanxueLog?.followupRecords || []).map(record => record.content),
        ...(item.xuanxueLog?.aiGenerateRecords || []).map(record => record.content),
      ].join('\n').toLowerCase();
      return source.includes(normalizedKeyword);
    });

  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const safePageSize = Math.max(parseInt(pageSize, 10) || 20, 1);
  const offset = (safePage - 1) * safePageSize;

  return res.json({
    code: 200,
    data: {
      list: filtered.slice(offset, offset + safePageSize),
      total: filtered.length,
      page: safePage,
      pageSize: safePageSize,
    },
  });
}

exports.getXuanxueDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.BaziHistory.findOne({
      where: { id },
      include: [
        { model: db.User, as: 'user', attributes: ['id', 'nickname'], required: false },
      ],
    });

    if (!history) {
      return res.json({ code: 404, msg: '记录不存在' });
    }

    return res.json({
      code: 200,
      data: buildXuanxueHistoryRecord(history),
    });
  } catch (e) {
    return res.json({ code: 500, msg: e.message });
  }
};

exports.list = async (req, res) => {
  try {
    const { page = 1, pageSize = 20, type } = req.query;
    const where = {};
    if (type && VALID_TYPES.includes(type)) where.type = type;

    const { count, rows } = await db.ApiLog.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: +pageSize,
      offset: (page - 1) * pageSize,
      include: [
        { model: db.Api, as: 'api', attributes: ['id', 'name', 'slug'] },
        { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
      ],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.stats = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const total = await db.ApiLog.count();
    const todayCount = await db.ApiLog.count({ where: { createdAt: { [Op.gte]: today } } });

    const typeStats = await db.ApiLog.findAll({
      attributes: ['type', [db.sequelize.fn('COUNT', '*'), 'count']],
      group: ['type'],
      order: [[db.sequelize.literal('count'), 'DESC']],
      raw: true,
    });

    res.json({ code: 200, data: { total, today: todayCount, typeStats } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.listByType = async (req, res) => {
  try {
    const { type } = req.params;
    if (!VALID_TYPES.includes(type)) return res.json({ code: 400, msg: '无效日志类型' });
    if (type === 'xuanxue') return listXuanxueLogs(req, res);

    const { page = 1, pageSize = 20, keyword, ip, responseCode, apiId, startDate, endDate } = req.query;
    const where = { type };

    if (keyword) {
      where[Op.or] = [
        { detail: { [Op.like]: `%${keyword}%` } },
        { request_params: { [Op.like]: `%${keyword}%` } },
      ];
    }
    if (ip) where.ip = { [Op.like]: `%${ip}%` };
    if (responseCode) where.response_code = +responseCode;
    if (apiId) {
      if (apiId === 'ai') {
        where.detail = { [Op.like]: '%AI外部调用%' };
      } else {
        where.api_id = +apiId;
      }
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(`${endDate}T23:59:59.999`);
    }

    const { count, rows } = await db.ApiLog.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: +pageSize,
      offset: (page - 1) * pageSize,
      include: [
        { model: db.Api, as: 'api', attributes: ['id', 'name', 'slug'] },
        { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
      ],
    });
    res.json({ code: 200, data: { list: rows, total: count, page: +page, pageSize: +pageSize } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.statsByType = async (req, res) => {
  try {
    const { type } = req.params;
    if (!VALID_TYPES.includes(type)) return res.json({ code: 400, msg: '无效日志类型' });

    if (type === 'xuanxue') {
      const today = new Date().toISOString().slice(0, 10);
      const total = await db.BaziHistory.count();
      const todayCount = await db.BaziHistory.count({ where: { created_at: { [Op.gte]: today } } });
      return res.json({ code: 200, data: { total, today: todayCount, type } });
    }

    const today = new Date().toISOString().slice(0, 10);
    const total = await db.ApiLog.count({ where: { type } });
    const todayCount = await db.ApiLog.count({ where: { type, createdAt: { [Op.gte]: today } } });

    res.json({ code: 200, data: { total, today: todayCount, type } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
