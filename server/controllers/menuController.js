const db = require('../models');
const { log } = require('../services/logService');
const { getUserPermissions, SUPER_ADMIN_PERMS } = require('../middleware/permission');

exports.list = async (req, res) => {
  try {
    const { type } = req.query;
    const where = { is_visible: 1 };
    if (type) where.type = type;
    const menus = await db.Menu.findAll({
      where,
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    res.json({ code: 200, data: menus });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminList = async (req, res) => {
  try {
    const { type } = req.query;
    const where = {};
    if (type) where.type = type;
    const menus = await db.Menu.findAll({
      where,
      order: [['type', 'ASC'], ['sort_order', 'ASC'], ['id', 'ASC']],
    });
    res.json({ code: 200, data: menus });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminNav = async (req, res) => {
  try {
    const permissions = await getUserPermissions(req.user);
    const isSuperAdmin = req.user?.role?.name === 'super_admin';
    const where = { type: 'admin' };
    const menus = await db.Menu.findAll({
      where,
      order: [['type', 'ASC'], ['sort_order', 'ASC'], ['id', 'ASC']],
    });

    const allowed = isSuperAdmin
      ? menus
      : menus.filter(menu => !menu.permission || permissions.includes(menu.permission));

    res.json({
      code: 200,
      data: allowed,
      permissions: isSuperAdmin ? SUPER_ADMIN_PERMS : permissions,
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const menu = await db.Menu.create(req.body);
    await log('admin', `创建菜单: ${menu.name}`, { req });
    res.json({ code: 200, msg: '创建成功', data: menu });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    await db.Menu.update(req.body, { where: { id: req.params.id } });
    await log('admin', `更新菜单ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Menu.destroy({ where: { id: req.params.id } });
    await log('admin', `删除菜单ID: ${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
