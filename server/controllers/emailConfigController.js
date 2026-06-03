const db = require('../models');
const { sendVerifyCode, verifyCode } = require('../services/emailService');
const { log } = require('../services/logService');

exports.sendCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.json({ code: 400, msg: '请输入邮箱地址' });
    const result = await sendVerifyCode(email);
    res.json(result);
  } catch (e) {
    res.json({ code: 500, msg: e.message || '发送验证码失败' });
  }
};

exports.getEmailConfig = async (req, res) => {
  try {
    const keys = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from_name'];
    const configs = await db.SiteConfig.findAll({ where: { key: keys } });
    const data = {};
    configs.forEach(c => {
      if (c.key === 'smtp_pass') {
        data[c.key] = c.value ? '******' : '';
      } else {
        data[c.key] = c.value || '';
      }
    });
    res.json({ code: 200, data });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.setEmailConfig = async (req, res) => {
  try {
    const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name } = req.body;
    const entries = [
      { key: 'smtp_host', value: smtp_host || '' },
      { key: 'smtp_port', value: String(smtp_port || 465) },
      { key: 'smtp_user', value: smtp_user || '' },
      { key: 'smtp_from_name', value: smtp_from_name || '' },
    ];
    if (smtp_pass && smtp_pass !== '******') {
      entries.push({ key: 'smtp_pass', value: smtp_pass });
    }
    for (const entry of entries) {
      await db.SiteConfig.upsert(entry);
    }
    await log('admin', '更新邮箱验证配置', { req });
    res.json({ code: 200, msg: '保存成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.testEmailConfig = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.json({ code: 400, msg: '请输入测试邮箱' });
    await sendVerifyCode(email);
    res.json({ code: 200, msg: '测试邮件已发送，请检查收件箱' });
  } catch (e) {
    res.json({ code: 500, msg: e.message || '发送失败，请检查配置' });
  }
};