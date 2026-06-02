const crypto = require('crypto');
const db = require('../models');

function verifySign(req, res, next) {
  const slug = req.headers['x-api-slug'];

  if (!slug) return next();

  (async () => {
    try {
      const api = await db.Api.findOne({ where: { slug } });
      if (!api) return res.status(404).json({ code: 404, msg: '接口不存在' });

      req._apiRecord = api;

      if (!api.need_sign) return next();

      const timestamp = req.headers['x-timestamp'];
      const nonce = req.headers['x-nonce'];
      const sign = req.headers['x-sign'];

      if (!timestamp || !nonce || !sign) {
        return res.status(401).json({ code: 401, msg: '缺少签名参数（X-Timestamp, X-Nonce, X-Sign）' });
      }

      const now = Date.now();
      const ts = parseInt(timestamp, 10);
      if (isNaN(ts) || Math.abs(now - ts) > 300000) {
        return res.status(401).json({ code: 401, msg: '请求已过期（时间戳偏差超过5分钟）' });
      }

      if (!api.sign_secret) return res.status(500).json({ code: 500, msg: '接口未配置签名密钥' });

      let bodyStr = '';
      if (req.method === 'GET') {
        bodyStr = JSON.stringify(req.query);
      } else {
        bodyStr = JSON.stringify(req.body || {});
      }

      const raw = `${timestamp}${nonce}${slug}${bodyStr}`;
      const expected = crypto.createHmac('sha256', api.sign_secret).update(raw).digest('hex');

      if (sign !== expected) {
        console.log('[verifySign] 签名不匹配:', { sign, expected, raw: raw.substring(0, 200), bodyStr });
        return res.status(401).json({ code: 401, msg: '签名验证失败' });
      }

      next();
    } catch (e) {
      return res.status(500).json({ code: 500, msg: '签名验证异常' });
    }
  })();
}

module.exports = { verifySign };
