require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('./config');
const { sequelize, ensureDatabase } = require('./config/database');
const db = require('./models');

const app = express();

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ verify: (req, res, buf) => { req._rawBody = buf.toString(); } }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/articles', require('./routes/articles'));
app.use('/api/apis', require('./routes/apis'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/menus', require('./routes/menus'));
app.use('/api/config', require('./routes/siteConfig'));
app.use('/api/logs', require('./routes/logs'));
app.use('/api/members', require('./routes/members'));
app.use('/api/service', require('./routes/service'));
app.use('/api/roles', require('./routes/roles'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/xuanxue', require('./routes/xuanxue'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/email', require('./routes/email'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/card-keys', require('./routes/cardKeys'));
app.use('/api', require('./routes/skill'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 400, msg: '请求体不是合法的 JSON' });
  }
  res.status(500).json({ code: 500, msg: '服务器错误' });
});

(async () => {
  try {
    await ensureDatabase();
    await sequelize.sync({ force: false, logging: false });

    const apiLogsTable = await sequelize.getQueryInterface().describeTable('api_logs');
    if (!apiLogsTable.type) {
      await sequelize.getQueryInterface().addColumn('api_logs', 'type', { type: sequelize.Sequelize.STRING(20), defaultValue: 'api' });
    }
    if (!apiLogsTable.detail) {
      await sequelize.getQueryInterface().addColumn('api_logs', 'detail', { type: sequelize.Sequelize.TEXT });
    }
    if (apiLogsTable.api_id && apiLogsTable.api_id.allowNull === false) {
      await sequelize.getQueryInterface().changeColumn('api_logs', 'api_id', { type: sequelize.Sequelize.INTEGER, defaultValue: 0, allowNull: true });
    }
    if (apiLogsTable.ip && apiLogsTable.ip.allowNull === false) {
      await sequelize.getQueryInterface().changeColumn('api_logs', 'ip', { type: sequelize.Sequelize.STRING(50), defaultValue: '', allowNull: true });
    }

    try {
      await sequelize.query('ALTER TABLE api_logs DROP FOREIGN KEY api_logs_ibfk_1');
    } catch {}
    try {
      await sequelize.query('ALTER TABLE api_logs DROP FOREIGN KEY api_logs_ibfk_2');
    } catch {}

console.log('数据库同步完成');

    const aiModelsTable = await sequelize.getQueryInterface().describeTable('ai_models').catch(() => null);
    if (aiModelsTable) {
      if (!aiModelsTable.system_prompt) {
        await sequelize.getQueryInterface().addColumn('ai_models', 'system_prompt', {
          type: sequelize.Sequelize.TEXT('long'),
          allowNull: true,
          defaultValue: null,
        });
      }
      if (!aiModelsTable.enable_thinking) {
        await sequelize.getQueryInterface().addColumn('ai_models', 'enable_thinking', {
          type: sequelize.Sequelize.TINYINT,
          allowNull: false,
          defaultValue: 0,
        });
      }
    }

    const aiApiKeysTable = await sequelize.getQueryInterface().describeTable('ai_api_keys').catch(() => null);
    if (aiApiKeysTable) {
      if (!aiApiKeysTable.plain_key_encrypted) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'plain_key_encrypted', {
          type: sequelize.Sequelize.TEXT,
          allowNull: true,
        });
      }
      if (!aiApiKeysTable.allowed_models) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'allowed_models', {
          type: sequelize.Sequelize.JSON,
          allowNull: true,
        });
      }
      if (!aiApiKeysTable.rate_limit_per_day) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'rate_limit_per_day', {
          type: sequelize.Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 100,
        });
      }
      if (!aiApiKeysTable.total_limit) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'total_limit', {
          type: sequelize.Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
        });
      }
      if (!aiApiKeysTable.expires_at) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'expires_at', {
          type: sequelize.Sequelize.DATE,
          allowNull: true,
        });
      }
      if (!aiApiKeysTable.last_used_at) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'last_used_at', {
          type: sequelize.Sequelize.DATE,
          allowNull: true,
        });
      }
      if (!aiApiKeysTable.usage_count) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'usage_count', {
          type: sequelize.Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
        });
      }
      if (!aiApiKeysTable.total_used) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'total_used', {
          type: sequelize.Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
        });
      }
      if (!aiApiKeysTable.remark) {
        await sequelize.getQueryInterface().addColumn('ai_api_keys', 'remark', {
          type: sequelize.Sequelize.STRING(500),
          allowNull: true,
        });
      }
    }

    const baziHistoryTable = await sequelize.getQueryInterface().describeTable('bazi_history').catch(() => null);
    if (baziHistoryTable && !baziHistoryTable.ai_session) {
      await sequelize.getQueryInterface().addColumn('bazi_history', 'ai_session', {
        type: sequelize.Sequelize.TEXT('long'),
        allowNull: true,
      });
    }
    if (baziHistoryTable && !baziHistoryTable.deleted_at) {
      await sequelize.getQueryInterface().addColumn('bazi_history', 'deleted_at', {
        type: sequelize.Sequelize.DATE,
        allowNull: true,
      });
    }

    const usersTable = await sequelize.getQueryInterface().describeTable('users').catch(() => null);
    if (usersTable && !usersTable.xuanxue_daily_chart_limit) {
      await sequelize.getQueryInterface().addColumn('users', 'xuanxue_daily_chart_limit', {
        type: sequelize.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 2,
      });
    }
    if (usersTable && !usersTable.xuanxue_daily_followup_limit) {
      await sequelize.getQueryInterface().addColumn('users', 'xuanxue_daily_followup_limit', {
        type: sequelize.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 2,
      });
    }
    if (usersTable && !usersTable.invite_code) {
      await sequelize.getQueryInterface().addColumn('users', 'invite_code', {
        type: sequelize.Sequelize.STRING(20),
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.invited_by) {
      await sequelize.getQueryInterface().addColumn('users', 'invited_by', {
        type: sequelize.Sequelize.INTEGER,
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.register_ip) {
      await sequelize.getQueryInterface().addColumn('users', 'register_ip', {
        type: sequelize.Sequelize.STRING(64),
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.register_user_agent) {
      await sequelize.getQueryInterface().addColumn('users', 'register_user_agent', {
        type: sequelize.Sequelize.STRING(500),
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.invite_reward_status) {
      await sequelize.getQueryInterface().addColumn('users', 'invite_reward_status', {
        type: sequelize.Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'none',
      });
    }
    if (usersTable && !usersTable.invite_reward_note) {
      await sequelize.getQueryInterface().addColumn('users', 'invite_reward_note', {
        type: sequelize.Sequelize.STRING(500),
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.invite_reward_granted_at) {
      await sequelize.getQueryInterface().addColumn('users', 'invite_reward_granted_at', {
        type: sequelize.Sequelize.DATE,
        allowNull: true,
      });
    }
    if (usersTable && !usersTable.preferred_locale) {
      await sequelize.getQueryInterface().addColumn('users', 'preferred_locale', {
        type: sequelize.Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'zh-CN',
      });
    }
    if (usersTable?.xuanxue_daily_chart_limit) {
      await sequelize.getQueryInterface().changeColumn('users', 'xuanxue_daily_chart_limit', {
        type: sequelize.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 2,
      });
    }
    if (usersTable?.xuanxue_daily_followup_limit) {
      await sequelize.getQueryInterface().changeColumn('users', 'xuanxue_daily_followup_limit', {
        type: sequelize.Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 2,
      });
    }

    const [emailUniqueIndex] = await sequelize.query(
      "SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND INDEX_NAME = 'users_email_unique'",
      { type: sequelize.QueryTypes.SELECT }
    ).catch(() => []);
    if (!emailUniqueIndex || emailUniqueIndex.length === 0) {
      const [emailDups] = await sequelize.query(
        "SELECT email, COUNT(*) as cnt FROM users WHERE email IS NOT NULL AND email != '' GROUP BY email HAVING cnt > 1",
        { type: sequelize.QueryTypes.SELECT }
      ).catch(() => []);
      if (!emailDups || emailDups.length === 0) {
        await sequelize.getQueryInterface().addIndex('users', ['email'], {
          name: 'users_email_unique',
          unique: true,
          where: { email: { [sequelize.Sequelize.Op.ne]: null } },
        }).catch(() => {});
      }
    }

    const roleCount = await db.Role.count();
    if (roleCount === 0) {
      await db.Role.bulkCreate([
        {
          name: 'super_admin', display_name: '超级管理员',
          description: '拥有系统全部权限',
          permissions: ['dashboard', 'article', 'api', 'comment', 'menu', 'member', 'log', 'config', 'account', 'role', 'xuanxue', 'bazi', 'meihua', 'liuyao', 'ziwei', 'fengshui', 'ai_model', 'skill', 'card_key_unused', 'card_key_used'],
          status: 1, sort_order: 0,
        },
        {
          name: 'editor', display_name: '编辑',
          description: '可管理文章和评论',
          permissions: ['dashboard', 'article', 'comment'],
          status: 1, sort_order: 1,
        },
        {
          name: 'viewer', display_name: '访客',
          description: '仅可查看仪表盘',
          permissions: ['dashboard'],
          status: 1, sort_order: 2,
        },
      ]);
      console.log('默认角色已创建');
    }

    const adminRole = await db.Role.findOne({ where: { name: 'super_admin' } });
    const userWithRole = await db.User.count({ where: { role_id: { [db.Sequelize.Op.ne]: null } } });
    if (userWithRole === 0 && adminRole) {
      const bcrypt = require('bcryptjs');
      const [user, created] = await db.User.findOrCreate({
        where: { username: 'admin' },
        defaults: { nickname: '酸奶真君', password: bcrypt.hashSync('admin123', 10), status: 1, role_id: adminRole.id },
      });
      if (!created) await user.update({ role_id: adminRole.id });
      console.log('默认管理员账号已创建: admin / admin123');
    }

    const frontMenuCount = await db.Menu.count({ where: { type: 'front' } });
    if (frontMenuCount === 0) {
      await db.Menu.bulkCreate([
        { name: '首页', path: '/', icon: 'HomeOutlined', sort_order: 1, type: 'front' },
        { name: '免费接口', path: '/api', icon: 'ApiOutlined', sort_order: 2, type: 'front' },
        { name: '关于', path: '/about', icon: 'InfoCircleOutlined', sort_order: 3, type: 'front' },
      ]);
    }

    const adminMenuCount = await db.Menu.count({ where: { type: 'admin' } });
    if (adminMenuCount === 0) {
      await db.Menu.bulkCreate([
        { name: '仪表盘', path: '/admin', icon: 'Odometer', sort_order: 1, type: 'admin', permission: 'dashboard', parent_id: 0 },
        { name: '文章管理', path: '/admin/articles', icon: 'Document', sort_order: 2, type: 'admin', permission: 'article', parent_id: 0 },
        { name: '接口管理', path: '/admin/apis', icon: 'Connection', sort_order: 3, type: 'admin', permission: 'api', parent_id: 0 },
        { name: '评论管理', path: '/admin/comments', icon: 'ChatDotRound', sort_order: 4, type: 'admin', permission: 'comment', parent_id: 0 },
        { name: '日志管理', path: '', icon: 'TrendCharts', sort_order: 5, type: 'admin', permission: 'log', parent_id: 0, is_group: 1 },
        { name: 'API调用', path: '/admin/logs/api', icon: 'Connection', sort_order: 51, type: 'admin', permission: 'log', parent_id: 5 },
        { name: '玄学工具', path: '/admin/logs/xuanxue', icon: 'Star', sort_order: 52, type: 'admin', permission: 'log', parent_id: 5 },
        { name: '管理操作', path: '/admin/logs/admin', icon: 'Setting', sort_order: 53, type: 'admin', permission: 'log', parent_id: 5 },
        { name: '权限管理', path: '', icon: 'Key', sort_order: 6, type: 'admin', permission: null, parent_id: 0, is_group: 1 },
        { name: '账号管理', path: '/admin/accounts', icon: 'Avatar', sort_order: 7, type: 'admin', permission: 'account', parent_id: 6 },
        { name: '角色管理', path: '/admin/roles', icon: 'Key', sort_order: 8, type: 'admin', permission: 'role', parent_id: 6 },
        { name: '菜单管理', path: '/admin/menus', icon: 'Menu', sort_order: 9, type: 'admin', permission: 'menu', parent_id: 6 },
        { name: '会员管理', path: '/admin/members', icon: 'User', sort_order: 10, type: 'admin', permission: 'member', parent_id: 6 },
        { name: '站点配置', path: '', icon: 'Setting', sort_order: 11, type: 'admin', permission: null, parent_id: 0, is_group: 1 },
        { name: '站点设置', path: '/admin/config', icon: 'Setting', sort_order: 111, type: 'admin', permission: 'config', parent_id: 11 },
        { name: '邮箱验证', path: '/admin/email-config', icon: 'Message', sort_order: 112, type: 'admin', permission: 'config', parent_id: 11 },
        { name: '玄学世界', path: '', icon: 'Star', sort_order: 12, type: 'admin', permission: null, parent_id: 0, is_group: 1 },
        { name: '八字解析', path: '/admin/bazi', icon: 'Sunrise', sort_order: 13, type: 'admin', permission: 'bazi', parent_id: 12 },
        { name: '梅花解析', path: '/admin/meihua', icon: 'Flower', sort_order: 14, type: 'admin', permission: 'meihua', parent_id: 12 },
        { name: '六爻解析', path: '/admin/liuyao', icon: 'Grid', sort_order: 15, type: 'admin', permission: 'liuyao', parent_id: 12 },
        { name: '紫微解析', path: '/admin/ziwei', icon: 'Compass', sort_order: 16, type: 'admin', permission: 'ziwei', parent_id: 12 },
        { name: 'AI模型管理', path: '/admin/ai-models', icon: 'Cpu', sort_order: 17, type: 'admin', permission: 'ai_model', parent_id: 0 },
        { name: '技能管理', path: '/admin/skills', icon: 'Notebook', sort_order: 18, type: 'admin', permission: 'skill', parent_id: 0 },
      ]);
    } else {
      const logGroup = await db.Menu.findOne({ where: { name: '日志管理', type: 'admin', is_group: 1 } });
      if (!logGroup) {
        const oldLog = await db.Menu.findOne({ where: { name: '调用日志', type: 'admin' } });
        if (oldLog) {
          await oldLog.update({ name: '日志管理', path: '', is_group: 1 });
          const logSO = oldLog.sort_order;
          const existing = await db.Menu.count({ where: { parent_id: logSO } });
          if (existing === 0) {
            await db.Menu.bulkCreate([
              { name: 'API调用', path: '/admin/logs/api', icon: 'Connection', sort_order: 51, type: 'admin', permission: 'log', parent_id: logSO },
              { name: '玄学工具', path: '/admin/logs/xuanxue', icon: 'Star', sort_order: 52, type: 'admin', permission: 'log', parent_id: logSO },
              { name: '管理操作', path: '/admin/logs/admin', icon: 'Setting', sort_order: 54, type: 'admin', permission: 'log', parent_id: logSO },
              { name: '通用日志', path: '/admin/logs/external', icon: 'Document', sort_order: 55, type: 'admin', permission: 'log', parent_id: logSO },
            ]);
          }
        } else {
          const last = await db.Menu.findOne({ where: { type: 'admin', parent_id: 0 }, order: [['sort_order', 'DESC']] });
          const so = (last?.sort_order || 5) + 1;
          await db.Menu.create({ name: '日志管理', path: '', icon: 'TrendCharts', sort_order: so, type: 'admin', permission: 'log', is_group: 1 });
          await db.Menu.bulkCreate([
            { name: 'API调用', path: '/admin/logs/api', icon: 'Connection', sort_order: 51, type: 'admin', permission: 'log', parent_id: so },
            { name: '玄学工具', path: '/admin/logs/xuanxue', icon: 'Star', sort_order: 52, type: 'admin', permission: 'log', parent_id: so },
            { name: '管理操作', path: '/admin/logs/admin', icon: 'Setting', sort_order: 54, type: 'admin', permission: 'log', parent_id: so },
            { name: '通用日志', path: '/admin/logs/external', icon: 'Document', sort_order: 55, type: 'admin', permission: 'log', parent_id: so },
          ]);
        }
      }

      const extLogMenu = await db.Menu.findOne({ where: { path: '/admin/logs/external', type: 'admin' } });
      if (!extLogMenu) {
        const logGroup2 = await db.Menu.findOne({ where: { name: '日志管理', type: 'admin', is_group: 1 } });
        if (logGroup2) {
          await db.Menu.create({ name: '通用日志', path: '/admin/logs/external', icon: 'Document', sort_order: 55, type: 'admin', permission: 'log', parent_id: logGroup2.sort_order });
        }
      }

      const xuanxueGroup = await db.Menu.findOne({ where: { name: '玄学世界', type: 'admin', is_group: 1 } });
      if (!xuanxueGroup) {
        const oldXuanxue = await db.Menu.findOne({ where: { name: '玄学世界', type: 'admin' } });
        if (!oldXuanxue) {
          const last = await db.Menu.findOne({ where: { type: 'admin', parent_id: 0 }, order: [['sort_order', 'DESC']] });
          const so = (last?.sort_order || 11) + 1;
          await db.Menu.create({ name: '玄学世界', path: '', icon: 'Star', sort_order: so, type: 'admin', permission: null, is_group: 1 });
          await db.Menu.bulkCreate([
            { name: '八字解析', path: '/admin/bazi', icon: 'Sunrise', sort_order: so + 1, type: 'admin', permission: 'bazi', parent_id: so },
            { name: '梅花解析', path: '/admin/meihua', icon: 'Flower', sort_order: so + 2, type: 'admin', permission: 'meihua', parent_id: so },
            { name: '六爻解析', path: '/admin/liuyao', icon: 'Grid', sort_order: so + 3, type: 'admin', permission: 'liuyao', parent_id: so },
            { name: '紫微解析', path: '/admin/ziwei', icon: 'Compass', sort_order: so + 4, type: 'admin', permission: 'ziwei', parent_id: so },
          ]);
        } else {
          await oldXuanxue.update({ is_group: 1, path: '' });
        }
      }

      const aiModelMenu = await db.Menu.findOne({ where: { path: '/admin/ai-models', type: 'admin' } });
      if (!aiModelMenu) {
        await db.Menu.create({ name: 'AI模型管理', path: '/admin/ai-models', icon: 'Cpu', sort_order: 17, type: 'admin', permission: 'ai_model', parent_id: 0 });
      }

      const skillMenu = await db.Menu.findOne({ where: { path: '/admin/skills', type: 'admin' } });
      if (!skillMenu) {
        await db.Menu.create({ name: '技能管理', path: '/admin/skills', icon: 'Notebook', sort_order: 18, type: 'admin', permission: 'skill', parent_id: 0 });
      }

      const inviteStatsMenu = await db.Menu.findOne({ where: { path: '/admin/invite-stats', type: 'admin' } });
      if (!inviteStatsMenu) {
        await db.Menu.create({ name: '邀请统计', path: '/admin/invite-stats', icon: 'User', sort_order: 19, type: 'admin', permission: 'member', parent_id: 0 });
      }

      const cardKeyGroup = await db.Menu.findOne({ where: { name: '卡密仓库', type: 'admin', is_group: 1 } });
      if (!cardKeyGroup) {
        const last = await db.Menu.findOne({ where: { type: 'admin', parent_id: 0 }, order: [['sort_order', 'DESC']] });
        const so = (last?.sort_order || 18) + 1;
        await db.Menu.create({ name: '卡密仓库', path: '', icon: 'Key', sort_order: so, type: 'admin', permission: null, is_group: 1 });
        await db.Menu.bulkCreate([
          { name: '未使用卡密', path: '/admin/card-keys', icon: 'Ticket', sort_order: so * 10 + 1, type: 'admin', permission: 'card_key', parent_id: so },
          { name: '已使用卡密', path: '/admin/card-keys/used', icon: 'Ticket', sort_order: so * 10 + 2, type: 'admin', permission: 'card_key', parent_id: so },
        ]);
      }

      const unusedCardMenu = await db.Menu.findOne({ where: { path: '/admin/card-keys', type: 'admin' } });
      if (unusedCardMenu && unusedCardMenu.permission !== 'card_key_unused') {
        await unusedCardMenu.update({ permission: 'card_key_unused' });
      }
      const usedCardMenu = await db.Menu.findOne({ where: { path: '/admin/card-keys/used', type: 'admin' } });
      if (usedCardMenu && usedCardMenu.permission !== 'card_key_used') {
        await usedCardMenu.update({ permission: 'card_key_used' });
      }

      const configGroup = await db.Menu.findOne({ where: { name: '站点配置', type: 'admin', is_group: 1 } });
      if (!configGroup) {
        const oldConfig = await db.Menu.findOne({ where: { name: '站点配置', type: 'admin', parent_id: 0 } });
        if (oldConfig && !oldConfig.is_group) {
          await oldConfig.update({ is_group: 1, path: '', permission: null });
          const configSO = oldConfig.sort_order;
          const existingSiteConfig = await db.Menu.findOne({ where: { path: '/admin/config', type: 'admin' } });
          if (!existingSiteConfig) {
            await db.Menu.create({ name: '站点设置', path: '/admin/config', icon: 'Setting', sort_order: configSO * 10 + 1, type: 'admin', permission: 'config', parent_id: configSO });
          }
          const existingEmailConfig = await db.Menu.findOne({ where: { path: '/admin/email-config', type: 'admin' } });
          if (!existingEmailConfig) {
            await db.Menu.create({ name: '邮箱验证', path: '/admin/email-config', icon: 'Message', sort_order: configSO * 10 + 2, type: 'admin', permission: 'config', parent_id: configSO });
          }
        } else if (!oldConfig) {
          const last = await db.Menu.findOne({ where: { type: 'admin', parent_id: 0 }, order: [['sort_order', 'DESC']] });
          const so = (last?.sort_order || 11) + 1;
          await db.Menu.create({ name: '站点配置', path: '', icon: 'Setting', sort_order: so, type: 'admin', permission: null, is_group: 1 });
          await db.Menu.bulkCreate([
            { name: '站点设置', path: '/admin/config', icon: 'Setting', sort_order: so * 10 + 1, type: 'admin', permission: 'config', parent_id: so },
            { name: '邮箱验证', path: '/admin/email-config', icon: 'Message', sort_order: so * 10 + 2, type: 'admin', permission: 'config', parent_id: so },
          ]);
        }
      } else {
        const existingEmailConfig = await db.Menu.findOne({ where: { path: '/admin/email-config', type: 'admin' } });
        if (!existingEmailConfig) {
          await db.Menu.create({ name: '邮箱验证', path: '/admin/email-config', icon: 'Message', sort_order: configGroup.sort_order * 10 + 2, type: 'admin', permission: 'config', parent_id: configGroup.sort_order });
        }
        const existingSiteConfig = await db.Menu.findOne({ where: { path: '/admin/config', type: 'admin' } });
        if (!existingSiteConfig) {
          await db.Menu.create({ name: '站点设置', path: '/admin/config', icon: 'Setting', sort_order: configGroup.sort_order * 10 + 1, type: 'admin', permission: 'config', parent_id: configGroup.sort_order });
        }
      }

    }

      const fixedConfigGroup = await db.Menu.findOne({ where: { name: '绔欑偣閰嶇疆', type: 'admin', is_group: 1 } });
      if (fixedConfigGroup) {
        const siteConfigMenu = await db.Menu.findOne({ where: { path: '/admin/config', type: 'admin' } });
        if (siteConfigMenu) {
          await siteConfigMenu.update({
            parent_id: fixedConfigGroup.sort_order,
            sort_order: fixedConfigGroup.sort_order * 10 + 1,
            permission: 'config',
          });
        }

        const emailConfigMenu = await db.Menu.findOne({ where: { path: '/admin/email-config', type: 'admin' } });
        if (emailConfigMenu) {
          await emailConfigMenu.update({
            parent_id: fixedConfigGroup.sort_order,
            sort_order: fixedConfigGroup.sort_order * 10 + 2,
            permission: 'config',
          });
        }
      }

    const superAdmin = await db.Role.findOne({ where: { name: 'super_admin' } });
    if (superAdmin) {
      const perms = superAdmin.permissions || [];
      const needed = ['xuanxue','bazi','meihua','liuyao','ziwei','fengshui','ai_model','skill','card_key','card_key_unused','card_key_used'];
      let updated = false;
      for (const p of needed) {
        if (!perms.includes(p)) { perms.push(p); updated = true; }
      }
      if (updated) await superAdmin.update({ permissions: perms });
    }

    const apiCount = await db.Api.count({ where: { slug: 'calendar' } });
    if (apiCount === 0) {
      await db.Api.create({
        name: '万年历', slug: 'calendar',
        description: '万年历接口，支持公历、农历、干支、节气、节假日查询。',
        call_example: 'GET /api/service/calendar?year=2026&month=4&day=17',
        purchase_info: '免费接口，每天1000次/IP。',
        update_log: 'v1.0.0 - 初始版本',
        method: 'GET', endpoint: '/api/service/calendar',
        params_info: [
          { name: 'year', type: 'int', required: false, desc: '年份，默认当前年' },
          { name: 'month', type: 'int', required: false, desc: '月份，默认当前月' },
          { name: 'day', type: 'int', required: false, desc: '日期，默认当前日' },
        ],
        response_example: { code: 200, data: { message: '示例数据' } },
        is_active: 1, is_published: 1, rate_limit: 1000, need_auth: 0, sort_order: 1,
      });
    }

    const logApiCount = await db.Api.count({ where: { slug: 'log' } });
    if (logApiCount === 0) {
      await db.Api.create({
        name: '通用日志', slug: 'log',
        description: '通用日志接收接口，外部系统可通过此接口上报日志。',
        call_example: 'POST /api/service/log  Body: { source, level, message, data }',
        purchase_info: '免费接口，需签名验证。',
        update_log: 'v1.0.0 - 初始版本',
        method: 'POST', endpoint: '/api/service/log',
        params_info: [
          { name: 'source', type: 'string', required: true, desc: '来源系统标识' },
          { name: 'level', type: 'string', required: false, desc: '日志级别: debug/info/warn/error，默认 info' },
          { name: 'message', type: 'string', required: true, desc: '日志内容' },
          { name: 'data', type: 'object', required: false, desc: '附加数据（JSON）' },
          { name: 'timestamp', type: 'string', required: false, desc: '事件时间戳，不传则用服务器时间' },
        ],
        response_example: { code: 200, msg: 'ok' },
        is_active: 1, is_published: 1, rate_limit: 10000, need_auth: 0, need_sign: 1, sort_order: 2,
      });
    }

    app.listen(config.port, '0.0.0.0', () => {
      console.log(`服务器运行在 http://0.0.0.0:${config.port}`);
    });
  } catch (err) {
    console.error('启动失败:', err.message);
  }
})();
