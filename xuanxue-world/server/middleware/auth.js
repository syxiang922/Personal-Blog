const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../models');

const optionalAuth = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      const user = await db.User.findByPk(decoded.id, {
        attributes: { exclude: ['password'] },
        include: [{ model: db.Role, as: 'role' }],
      });
      if (user && user.status) req.user = user;
    } catch (e) {}
  }
  next();
};

const requiredAuth = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
  if (!token) return res.status(401).json({ code: 401, msg: '请先登录' });

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await db.User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: db.Role, as: 'role' }],
    });
    if (!user || !user.status) return res.status(401).json({ code: 401, msg: '用户不存在或已禁用' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ code: 401, msg: 'token无效或已过期' });
  }
};

module.exports = requiredAuth;
module.exports.optionalAuth = optionalAuth;
module.exports.requiredAuth = requiredAuth;
