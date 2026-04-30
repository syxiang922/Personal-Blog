const { Sequelize } = require('sequelize');
const config = require('../config');

const sequelize = new Sequelize(config.db.name, config.db.user, config.db.pass, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  logging: false,
  timezone: '+08:00',
  define: {
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci',
  },
});

async function ensureDatabase() {
  const tempSequelize = new Sequelize('', config.db.user, config.db.pass, {
    host: config.db.host,
    port: config.db.port,
    dialect: 'mysql',
    logging: false,
  });
  try {
    await tempSequelize.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
    console.log(`数据库 '${config.db.name}' 已就绪`);
  } catch (e) {
    console.error('创建数据库失败:', e.message);
  } finally {
    await tempSequelize.close();
  }
}

module.exports = { sequelize, ensureDatabase };
