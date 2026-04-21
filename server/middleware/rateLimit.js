const rateLimit = require('express-rate-limit');

// 内存存储：{ key: { count, limit, date } }
const counters = {};

// 每小时清理过期计数器
setInterval(() => {
  const today = new Date().toISOString().slice(0, 10);
  for (const key in counters) {
    if (counters[key].date !== today) delete counters[key];
  }
}, 3600000);

/**
 * IP 限流中间件（基于内存计数）
 * @param {number} apiId - API ID
 * @param {number} limit - 每日请求上限
 */
function ipRateLimit(apiId, limit) {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const today = new Date().toISOString().slice(0, 10);
    const key = `${apiId}:${ip}:${today}`;

    if (!counters[key]) {
      counters[key] = { count: 0, limit, date: today };
    }

    counters[key].count++;
    const remaining = counters[key].limit - counters[key].count;

    res.setHeader('X-RateLimit-Limit', String(counters[key].limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, remaining)));

    if (counters[key].count > counters[key].limit) {
      return res.status(429).json({ code: 429, msg: '今日调用次数已达上限' });
    }

    next();
  };
}

module.exports = { ipRateLimit };

module.exports.apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { code: 429, msg: '请求过于频繁' },
});
