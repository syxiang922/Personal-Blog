const db = require('../models');
const { Op } = require('sequelize');

exports.stats = async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const todayWhere = { createdAt: { [Op.gte]: today } };

    const [
      articleCount,
      apiCount,
      memberCount,
      commentCount,
      accountCount,
      roleCount,
      aiModelCount,
      logTotal,
      logToday,
      recentLogs,
    ] = await Promise.all([
      db.Article.count(),
      db.Api.count(),
      db.Member.count(),
      db.Comment.count(),
      db.User.count(),
      db.Role.count(),
      db.AiModel.count(),
      db.ApiLog.count(),
      db.ApiLog.count({ where: todayWhere }),
      db.ApiLog.findAll({
        order: [['createdAt', 'DESC']],
        limit: 8,
        attributes: ['id', 'type', 'detail', 'ip', 'response_code', 'createdAt'],
        include: [
          { model: db.Api, as: 'api', attributes: ['id', 'name', 'slug'] },
          { model: db.User, as: 'user', attributes: ['id', 'nickname'] },
        ],
      }),
    ]);

    res.json({
      code: 200,
      data: {
        counts: {
          articles: articleCount,
          apis: apiCount,
          members: memberCount,
          comments: commentCount,
          accounts: accountCount,
          roles: roleCount,
          aiModels: aiModelCount,
          logs: logTotal,
          logsToday: logToday,
        },
        recentLogs,
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
