const db = require('../models');

function getClientInfo(req) {
  return {
    ip: req?.ip || req?.connection?.remoteAddress || '',
    userAgent: req?.headers?.['user-agent'] || '',
  };
}

async function log(type, detail, { req, userId = null, apiId = 0, responseCode = 200, responseTime = 0, requestParams = '' } = {}) {
  try {
    const { ip, userAgent } = getClientInfo(req);
    await db.ApiLog.create({
      api_id: apiId,
      user_id: userId ?? req?.user?.id ?? null,
      type,
      ip,
      request_params: typeof requestParams === 'object' ? JSON.stringify(requestParams) : (requestParams || ''),
      response_code: responseCode,
      response_time: responseTime,
      user_agent: userAgent,
      detail: typeof detail === 'string' ? detail : JSON.stringify(detail),
    });
  } catch (e) {
    console.error('日志记录失败:', e.message);
  }
}

module.exports = { log };
