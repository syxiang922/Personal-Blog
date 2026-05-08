const router = require('express').Router();
const calendarService = require('../services/calendarService');
const { ipRateLimit } = require('../middleware/rateLimit');
const { verifySign } = require('../middleware/verifySign');
const { optionalAuth } = require('../middleware/auth');
const { log } = require('../services/logService');
const db = require('../models');

router.get('/calendar', optionalAuth, verifySign, async (req, res, next) => {
  const startTime = Date.now();
  const apiId = req._apiRecord ? req._apiRecord.id : 1;
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    const ip = req.ip || req.connection.remoteAddress;
    db.ApiLog.create({
      api_id: apiId,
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
    const api = req._apiRecord || await db.Api.findByPk(apiId);
    const limit = api ? api.rate_limit : 100;

    ipRateLimit(apiId, limit)(req, res, () => {
      calendarService.getCalendar(req, res);
    });
  } catch (e) {
    if (!res.headersSent) res.json({ code: 500, msg: e.message });
  }
});

router.post('/log', verifySign, async (req, res) => {
  const startTime = Date.now();
  const apiId = req._apiRecord ? req._apiRecord.id : null;
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    db.ApiLog.create({
      api_id: apiId,
      ip: req.ip || req.connection.remoteAddress,
      request_params: JSON.stringify(req.body),
      response_code: data.code,
      response_time: Date.now() - startTime,
      user_agent: req.headers['user-agent'],
      type: 'external',
      detail: req.body.message || '',
    }).catch(() => {});
    return originalJson(data);
  };

  try {
    const { source, level = 'info', message, data: logData, timestamp } = req.body;
    if (!source || !message) {
      return res.json({ code: 400, msg: 'source 和 message 不能为空' });
    }

    const validLevels = ['debug', 'info', 'warn', 'error'];
    if (!validLevels.includes(level)) {
      return res.json({ code: 400, msg: 'level 只支持 debug/info/warn/error' });
    }

    res.json({ code: 200, msg: 'ok' });
  } catch (e) {
    if (!res.headersSent) res.json({ code: 500, msg: e.message });
  }
});

module.exports = router;
