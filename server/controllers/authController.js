const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../models');

exports.register = async (req, res) => {
  try {
    const { phone, password, nickname, code } = req.body;
    if (!phone || !password || !nickname) return res.json({ code: 400, msg: '参数不完整' });

    const exists = await db.User.findOne({ where: { phone } });
    if (exists) return res.json({ code: 400, msg: '手机号已注册' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await db.User.create({ phone, password: hashed, nickname });
    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

    res.json({ code: 200, msg: '注册成功', data: { token, user: { id: user.id, nickname: user.nickname, avatar: user.avatar } } });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) return res.json({ code: 400, msg: '参数不完整' });

    const user = await db.User.findOne({ where: { phone } });
    if (!user) return res.json({ code: 400, msg: '用户不存在' });
    if (!user.status) return res.json({ code: 400, msg: '账号已被禁用' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.json({ code: 400, msg: '密码错误' });

    const token = jwt.sign({ id: user.id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
    res.json({
      code: 200, msg: '登录成功', data: {
        token, user: { id: user.id, nickname: user.nickname, avatar: user.avatar, role: user.role }
      }
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    res.json({ code: 200, data: user });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
