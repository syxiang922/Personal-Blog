require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('./config');
const db = require('./models');

const app = express();

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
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

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ code: 500, msg: '服务器错误' });
});

db.sequelize.sync({ alter: true }).then(() => {
  console.log('数据库同步完成');

  db.Menu.findAndCountAll().then(({ count }) => {
    if (count === 0) {
      db.Menu.bulkCreate([
        { name: '首页', path: '/', icon: 'HomeOutlined', sort_order: 1 },
        { name: '免费接口', path: '/api', icon: 'ApiOutlined', sort_order: 2 },
        { name: '关于', path: '/about', icon: 'InfoCircleOutlined', sort_order: 3 },
      ]);
    }
  });

  db.User.findAndCountAll({ where: { role: 'admin' } }).then(({ count }) => {
    if (count === 0) {
      const bcrypt = require('bcryptjs');
      db.User.create({
        username: 'admin', nickname: '酸奶真君', password: bcrypt.hashSync('admin123', 10),
        role: 'admin', status: 1,
      }).then(() => console.log('默认管理员账号已创建: admin / admin123'));
    }
  });

  db.Api.findAndCountAll({ where: { slug: 'calendar' } }).then(({ count }) => {
    if (count === 0) {
      db.Api.create({
        name: '万年历', slug: 'calendar',
        description: '万年历接口，支持公历、农历、干支、节气、节假日查询。传入日期参数即可获取完整的日历信息。',
        call_example: 'GET /api/service/calendar?year=2026&month=4&day=17\n\n返回数据包含：干支信息、公历日期、农历日期、节假日信息。',
        purchase_info: '免费接口，每天1000次/IP。如需更高频率，请联系管理员开通会员。',
        update_log: 'v1.0.0 - 初始版本，支持公历农历互查、干支纪年、节气查询、节假日查询',
        method: 'GET', endpoint: '/api/service/calendar',
        params_info: [
          { name: 'year', type: 'int', required: false, desc: '年份，默认当前年' },
          { name: 'month', type: 'int', required: false, desc: '月份，默认当前月' },
          { name: 'day', type: 'int', required: false, desc: '日期，默认当前日' },
        ],
        response_example: {
          code: 200,
          data: {
            ganzhi: { year: '丙午年', stem: '丙', branch: '午', zodiac: '马年', ganzhi_year: '丙午' },
            date: { year: 2026, month: 4, day: 17, weekDay: '星期五', dateStr: '2026年4月17日', isLeapYear: false, dayOfYear: 107, daysInMonth: 30 },
            lunar: { year: 2026, month: 3, day: 1, monthStr: '三月', dayStr: '初一', fullStr: '三月初一', isLeap: false },
            holidays: [],
          },
        },
        is_active: 1, is_published: 1, rate_limit: 1000, need_auth: 0, sort_order: 1,
      });
    }
  });

  app.listen(config.port, '127.0.0.1', () => {
    console.log(`服务器运行在 http://127.0.0.1:${config.port}`);
  });
}).catch(err => {
  console.error('数据库连接失败:', err.message);
});
