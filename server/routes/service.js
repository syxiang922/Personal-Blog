const router = require('express').Router();
const calendarService = require('../services/calendarService');
const { ipRateLimit } = require('../middleware/rateLimit');
const { verifySign } = require('../middleware/verifySign');
const { log } = require('../services/logService');
const db = require('../models');

router.get('/calendar', verifySign, async (req, res, next) => {
  const startTime = Date.now();
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    const ip = req.ip || req.connection.remoteAddress;
    db.ApiLog.create({
      api_id: 1,
      user_id: req.user?.id || null,
      ip,
      request_params: JSON.stringify(req.query),
      response_code: data.code,
      response_time: Date.now() - startTime,
      user_agent: req.headers['user-agent'],
    }).catch(() => {});
    log('api', `调用万年历: ${JSON.stringify(req.query)}`, { req }).catch(() => {});
    return originalJson(data);
  };

  try {
    // 从数据库读取当前 API 的 rate_limit
    const api = await db.Api.findByPk(1);
    const limit = api ? api.rate_limit : 100;

    ipRateLimit(1, limit)(req, res, () => {
      calendarService.getCalendar(req, res);
    });
  } catch (e) {
    if (!res.headersSent) res.json({ code: 500, msg: e.message });
  }
});

module.exports = router;
