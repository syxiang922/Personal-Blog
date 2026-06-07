const db = require('../models');
const { log } = require('../services/logService');
const { normalizePermissions } = require('../middleware/permission');

exports.list = async (req, res) => {
  try {
    const roles = await db.Role.findAll({
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    const list = await Promise.all(roles.map(async (r) => {
      const obj = r.toJSON();
      obj.permissions = normalizePermissions(obj.permissions || []);
      obj.user_count = await db.User.count({ where: { role_id: r.id } });
      return obj;
    }));
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.detail = async (req, res) => {
  try {
    const role = await db.Role.findByPk(req.params.id);
    if (!role) return res.json({ code: 404, msg: '角色不存在' });
    const data = role.toJSON();
    data.permissions = normalizePermissions(data.permissions || []);
    res.json({ code: 200, data });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, display_name, description, permissions, status, sort_order } = req.body;
    if (!name || !display_name) return res.json({ code: 400, msg: '参数不完整' });
    const exists = await db.Role.findOne({ where: { name } });
    if (exists) return res.json({ code: 400, msg: '角色标识已存在' });
    const role = await db.Role.create({ name, display_name, description, permissions: normalizePermissions(permissions || []), status: status ?? 1, sort_order: sort_order || 0 });
    await log('admin', `创建角色: ${display_name}`, { req });
    res.json({ code: 200, msg: '创建成功', data: role });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    const role = await db.Role.findByPk(req.params.id);
    if (!role) return res.json({ code: 404, msg: '角色不存在' });
    const { name, display_name, description, permissions, status, sort_order } = req.body;
    if (name && name !== role.name) {
      const exists = await db.Role.findOne({ where: { name } });
      if (exists) return res.json({ code: 400, msg: '角色标识已存在' });
    }
    await role.update({ name, display_name, description, permissions: normalizePermissions(permissions || []), status, sort_order });
    await log('admin', `更新角色: ${display_name || role.display_name}`, { req });
    res.json({ code: 200, msg: '更新成功', data: role });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const role = await db.Role.findByPk(req.params.id);
    if (!role) return res.json({ code: 404, msg: '角色不存在' });
    if (role.name === 'super_admin') return res.json({ code: 400, msg: '超级管理员角色不可删除' });
    const userCount = await db.User.count({ where: { role_id: role.id } });
    if (userCount > 0) return res.json({ code: 400, msg: `该角色下有 ${userCount} 个用户，请先转移用户` });
    await role.destroy();
    await log('admin', `删除角色: ${role.display_name}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
