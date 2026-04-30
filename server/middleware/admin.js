const db = require('../models');

module.exports = async (req, res, next) => {
  try {
    if (!req.user.role_id) return res.status(403).json({ code: 403, msg: '无管理员权限' });
    const role = await db.Role.findByPk(req.user.role_id);
    if (!role || !role.status) return res.status(403).json({ code: 403, msg: '角色不存在或已禁用' });
    next();
  } catch (e) {
    return res.status(500).json({ code: 500, msg: '权限检查失败' });
  }
};
