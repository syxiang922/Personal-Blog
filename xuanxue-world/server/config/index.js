require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'xuanxue_world',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || 'root',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  invite: {
    chartBonus: Number(process.env.INVITE_CHART_BONUS || 2),
    followupBonus: Number(process.env.INVITE_FOLLOWUP_BONUS || 5),
  },
  rateLimit: {
    free: 1000,
    windowMs: 24 * 60 * 60 * 1000,
  },
};
