const db = require('../models');

exports.list = async (req, res) => {
  try {
    const menus = await db.Menu.findAll({
      where: { is_visible: 1 },
      order: [['sort_order', 'ASC'], ['id', 'ASC']],
    });
    res.json({ code: 200, data: menus });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.adminList = async (req, res) => {
  try {
    const menus = await db.Menu.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']] });
    res.json({ code: 200, data: menus });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.create = async (req, res) => {
  try {
    const menu = await db.Menu.create(req.body);
    res.json({ code: 200, msg: '创建成功', data: menu });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.update = async (req, res) => {
  try {
    await db.Menu.update(req.body, { where: { id: req.params.id } });
    res.json({ code: 200, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await db.Menu.destroy({ where: { id: req.params.id } });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
