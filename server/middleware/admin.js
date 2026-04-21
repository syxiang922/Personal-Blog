module.exports = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ code: 403, msg: '无权限' });
  next();
};
