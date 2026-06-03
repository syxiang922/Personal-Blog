const db = require('../models');

const SUPER_ADMIN_PERMS = [
  'dashboard', 'article', 'api', 'comment', 'menu', 'member', 'log', 'config', 'account', 'role',
  'xuanxue', 'bazi', 'meihua', 'liuyao', 'ziwei', 'ai_model', 'skill', 'card_key',
];

async function getUserPermissions(user) {
  if (!user.role_id) return [];
  const role = await db.Role.findByPk(user.role_id);
  if (!role) return [];
  if (role.name === 'super_admin') return SUPER_ADMIN_PERMS;
  return role.permissions || [];
}

function checkPermission(permission) {
  return async (req, res, next) => {
    try {
      const perms = await getUserPermissions(req.user);
      if (perms.includes(permission)) return next();
      return res.status(403).json({ code: 403, msg: '无此操作权限' });
    } catch (e) {
      return res.status(500).json({ code: 500, msg: '权限检查失败' });
    }
  };
}

module.exports = { checkPermission, getUserPermissions, SUPER_ADMIN_PERMS };
