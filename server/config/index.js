require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'myweb',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || 'root',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  rateLimit: {
    free: 1000,
    windowMs: 24 * 60 * 60 * 1000,
  },
};
