const nodemailer = require('nodemailer');
const db = require('../models');
const { log } = require('./logService');

let transporter = null;

async function getTransporter() {
  const configs = await db.SiteConfig.findAll();
  const cfg = {};
  configs.forEach(item => { cfg[item.key] = item.value; });

  const host = cfg.smtp_host;
  const port = parseInt(cfg.smtp_port, 10) || 465;
  const secure = port === 465;
  const user = cfg.smtp_user;
  const pass = cfg.smtp_pass;

  if (!host || !user || !pass) {
    throw new Error('邮件服务未配置，请先在站点配置中填写 SMTP 信息');
  }

  if (transporter && transporter._cfgHost === host && transporter._cfgUser === user && transporter._cfgPass === pass) {
    return transporter;
  }

  transporter = nodemailer.createTransport({ host, port, secure, auth: { user, pass } });
  try {
    await transporter.verify();
  } catch (error) {
    transporter = null;
    const msg = error.message || '';
    if (msg.includes('550') || msg.includes('Invalid') || msg.includes('login')) {
      throw new Error(`SMTP 认证失败(${msg})，请检查发件邮箱、授权码和服务器配置`);
    }
    throw new Error(`SMTP 连接失败：${msg}`);
  }

  transporter._cfgHost = host;
  transporter._cfgUser = user;
  transporter._cfgPass = pass;
  return transporter;
}

async function sendVerifyCode(toEmail) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expires = Date.now() + 10 * 60 * 1000;

  await db.EmailCode.upsert({ email: toEmail, code, expires });

  const tp = await getTransporter();
  const configs = await db.SiteConfig.findAll();
  const cfg = {};
  configs.forEach(item => { cfg[item.key] = item.value; });

  const fromName = cfg.smtp_from_name || cfg.site_name || '站点';
  const fromAddr = cfg.smtp_user;

  await tp.sendMail({
    from: `"${fromName}" <${fromAddr}>`,
    to: toEmail,
    subject: `${fromName} - 邮箱验证码`,
    html: `<div style="max-width:480px;margin:0 auto;padding:32px;font-family:sans-serif;background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb">
      <h2 style="margin:0 0 16px;color:#111827;font-size:20px">邮箱验证码</h2>
      <p style="margin:0 0 8px;color:#374151;font-size:15px">您正在注册 <strong>${fromName}</strong> 账号，验证码为：</p>
      <div style="margin:16px 0;padding:12px 24px;background:#fff;text-align:center;border-radius:8px;border:1px dashed #f59e0b">
        <span style="font-size:32px;font-weight:700;color:#92400e;letter-spacing:6px">${code}</span>
      </div>
      <p style="margin:8px 0 0;color:#6b7280;font-size:13px">验证码 10 分钟内有效，请勿泄露给他人。</p>
    </div>`,
  });

  await log('admin', `发送邮箱验证码: ${toEmail}`, { userId: 0 });
  return { code: 200, msg: '验证码已发送' };
}

async function verifyCode(email, code) {
  const record = await db.EmailCode.findOne({ where: { email } });
  if (!record) return { valid: false, reason: 'no_record' };
  if (record.code !== code) return { valid: false, reason: 'code_mismatch' };
  if (Date.now() > record.expires) {
    await record.destroy();
    return { valid: false, reason: 'expired' };
  }
  await record.destroy();
  return { valid: true };
}

module.exports = { getTransporter, sendVerifyCode, verifyCode };
