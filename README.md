# nayuyu.top

个人网站全栈项目。前端 Vue3 + Element Plus，后端 Express 5 + Sequelize + MySQL。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3.5、Vue Router 4、Pinia、Element Plus、Axios、Sass |
| 构建工具 | Vite 8 |
| 后端 | Express 5、Sequelize 6、MySQL2、JWT、bcryptjs |
| 数据库 | MySQL 5.7+（utf8mb4） |

## 项目结构

```
nayuyu.top/
├── server/                  # 后端
│   ├── app.js               # 入口：Express 初始化、数据库同步、菜单/角色/API 初始化、启动
│   ├── config/
│   │   ├── index.js         # 端口、数据库、JWT 配置（读 .env）
│   │   └── database.js      # Sequelize 实例、ensureDatabase()
│   ├── models/              # Sequelize 模型（自动加载）
│   │   ├── index.js         # fs.readdirSync 自动 import 所有模型
│   │   ├── User.js          # 用户
│   │   ├── Role.js          # 角色（permissions JSON 数组）
│   │   ├── Article.js       # 文章
│   │   ├── Api.js           # API 接口信息（含签名密钥）
│   │   ├── ApiLog.js        # 统一日志表（type: api/xuanxue/admin/external）
│   │   ├── Menu.js          # 菜单（type: front/admin，is_group 分组）
│   │   ├── Comment.js       # 评论
│   │   ├── Member.js        # 会员（API 调用授权）
│   │   ├── SiteConfig.js    # 站点配置
│   │   ├── AiModel.js       # AI 模型（encryptKey/decryptKey/resolveEndpoint）
│   │   ├── AiApiKey.js      # AI API 密钥（SHA256 哈希存储）
│   │   └── ...              # 其他模型
│   ├── controllers/         # 业务逻辑
│   ├── routes/              # 路由定义
│   │   ├── ai.js            # AI 外部调用（/external/chat 在 auth 之前）+ 模型/密钥 CRUD
│   │   ├── service.js       # 万年历（GET /calendar）+ 通用日志（POST /log），签名验证
│   │   ├── xuanxue.js       # 玄学工具路由
│   │   └── ...
│   ├── middleware/
│   │   ├── auth.js          # requiredAuth（JWT）、optionalAuth
│   │   ├── admin.js         # 管理员检查
│   │   ├── permission.js    # 权限检查（SUPER_ADMIN_PERMS 硬编码）
│   │   ├── rateLimit.js     # IP 限流
│   │   └── verifySign.js    # HMAC-SHA256 签名验证
│   ├── services/
│   │   ├── calendarService.js  # 万年历（公历/农历/干支/节气）
│   │   ├── logService.js       # 统一日志写入 api_logs
│   │   └── ...                 # 玄学、AI 等服务
│   └── .env                 # 环境变量（不入库）
├── web/                     # 前端
│   ├── src/
│   │   ├── views/           # 前台页面
│   │   ├── admin/           # 后台管理（AdminLayout.vue + views/）
│   │   ├── api/             # Axios 封装 + 接口定义（index.js）
│   │   ├── stores/          # Pinia（user store）
│   │   ├── router/          # 路由配置（前台 + 后台 /admin/*）
│   │   └── components/      # 公共组件
│   └── vite.config.js       # Vite 配置（proxy /api → localhost:3000）
├── docs/                    # 项目文档
└── .gitignore
```

## 环境要求

- Node.js >= 18
- MySQL >= 5.7
- npm 或 pnpm

## 安装部署

### 1. 克隆项目

```bash
git clone <repo-url> nayuyu.top
cd nayuyu.top
```

### 2. 配置后端环境变量

在 `server/` 目录下创建 `.env` 文件：

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=myweb
DB_USER=root
DB_PASS=your_mysql_password
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
AI_KEY_SECRET=your_ai_encryption_secret
```

> `AI_KEY_SECRET` 用于加密存储 AI 模型的 API Key（AES-256-CBC）。如果不设置，将使用默认值 `nayuyu-ai-default-secret`。

### 3. 安装依赖

```bash
cd server && npm install
cd ../web && npm install
```

### 4. 启动后端

```bash
cd server
npm run dev    # 开发模式（nodemon）
# 或
npm start      # 生产模式
```

首次启动会自动：
- 创建数据库（如不存在）
- 通过 `sequelize.sync({ force: false })` 同步表结构
- 初始化前台菜单（首页、免费接口、玄学工具、关于）
- 初始化后台菜单（仪表盘、文章管理、接口管理、评论管理、日志管理、权限管理、玄学管理、AI模型管理）
- 初始化默认角色（超级管理员、编辑、访客）
- 初始化 API 记录（万年历、通用日志）
- 创建默认管理员账号 `admin` / `admin123`

### 5. 启动前端

```bash
cd web
npm run dev
```

前端运行在 `http://localhost:5173`，通过 Vite 代理将 `/api` 转发到 `http://localhost:3000`。

## 生产部署

### 构建前端

```bash
cd web
npm run build
```

产物输出到 `web/dist/`。

### Nginx 配置参考

```nginx
server {
    listen 80;
    server_name nayuyu.top www.nayuyu.top;

    # 前端静态文件
    root /path/to/nayuyu.top/web/dist;
    index index.html;

    # 前端路由 history 模式
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # SSE 支持
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
    }

    # 上传文件
    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

### 使用 PM2 管理后端进程

```bash
npm install -g pm2
cd server
pm2 start app.js --name nayuyu-api
pm2 save
pm2 startup
```

## 数据库

### 表结构说明

项目使用 `sequelize.sync({ force: false })`，**不会自动修改已有的表结构**。如果模型定义有变更（新增字段、修改类型等），需要手动处理：

1. **新增字段**：手动 ALTER TABLE 添加，或在开发环境 DROP 表后重启（数据会丢失）
2. **修改字段**：手动 ALTER TABLE
3. **新增表**：重启自动创建

### 备份

```bash
mysqldump -u root -p --single-transaction --routines --triggers myweb > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 恢复

```bash
mysql -u root -p myweb < backup_20260508_153000.sql
```

## 功能模块

### 前台

| 模块 | 路径 | 说明 |
|------|------|------|
| 首页 | / | 文章列表、公告 |
| 文章详情 | /article/:id | Markdown 渲染、评论 |
| 免费接口 | /api | API 列表（is_published=1 才显示） |
| 接口详情 | /api/:id | 参数说明、调用示例、签名文档 |
| 玄学工具 | /xuanxue/* | 八字/紫微/梅花/六爻 |
| 登录/注册 | /login, /register | JWT 认证 |
| 关于 | /about | 站点介绍 |

### 后台管理（/admin）

| 模块 | 路径 | 权限标识 | 说明 |
|------|------|----------|------|
| 仪表盘 | /admin | dashboard | 统计概览 |
| 文章管理 | /admin/articles | article | 文章 CRUD |
| 接口管理 | /admin/apis | api | API CRUD、签名密钥、对外显示开关 |
| 评论管理 | /admin/comments | comment | 评论审核 |
| 日志管理 | — | log | 分组菜单 |
| ├ API调用 | /admin/logs/api | log | API 调用日志（万年历、AI 外部调用等） |
| ├ 玄学工具 | /admin/logs/xuanxue | log | 玄学工具使用日志 |
| ├ 管理操作 | /admin/logs/admin | log | 管理员操作日志 |
| └ 通用日志 | /admin/logs/external | log | 外部系统上报的日志 |
| 权限管理 | — | — | 分组菜单 |
| ├ 账号管理 | /admin/accounts | account | 用户 CRUD、重置密码、分配角色 |
| ├ 角色管理 | /admin/roles | role | 角色 CRUD、权限分配 |
| └ 菜单管理 | /admin/menus | menu | 前台/后台菜单管理 |
| 玄学管理 | — | — | 分组菜单 |
| ├ 八字管理 | /admin/bazi | bazi | 八字排盘历史记录 |
| ├ 梅花解析 | /admin/meihua | meihua | 梅花易数历史 |
| ├ 六爻预测 | /admin/liuyao | liuyao | 六爻历史 |
| └ 紫微斗数 | /admin/ziwei | ziwei | 紫微斗数历史 |
| AI模型管理 | /admin/ai-models | ai_model | AI 模型配置 + API 密钥管理 |
| 会员管理 | /admin/members | member | 会员授权 |
| 站点配置 | /admin/config | config | 键值对配置 |

## API 路由

| 路径前缀 | 说明 | 认证方式 |
|----------|------|----------|
| `/api/auth` | 注册、登录、资料 | 部分需 JWT |
| `/api/articles` | 文章 CRUD | 写操作需 admin |
| `/api/apis` | API 接口管理 | 写操作需 admin |
| `/api/comments` | 评论 | 写操作需登录 |
| `/api/menus` | 菜单 | 写操作需 admin |
| `/api/config` | 站点配置 | 写操作需 admin |
| `/api/logs` | 日志查询 | admin |
| `/api/members` | 会员管理 | admin |
| `/api/roles` | 角色管理 | admin |
| `/api/accounts` | 账号管理 | admin |
| `/api/xuanxue` | 玄学工具 | 部分需登录 |
| `/api/service/calendar` | 万年历 | 签名验证（可选） |
| `/api/service/log` | 通用日志接收 | 签名验证 |
| `/api/ai/external/chat` | AI 外部调用 | X-API-Key |
| `/api/ai/models` | AI 模型 CRUD | admin |
| `/api/ai/keys` | AI 密钥 CRUD | admin |

## AI 外部调用接口

### 认证

请求头携带 `X-API-Key: nyai_xxx`（密钥在后台 AI模型管理 中创建）。

### 非流式调用

```
POST /api/ai/external/chat
X-API-Key: nyai_xxx
Content-Type: application/json

{
  "messages": [{"role": "user", "content": "hello"}]
}
```

### 流式调用（SSE）

```
POST /api/ai/external/chat
X-API-Key: nyai_xxx
Content-Type: application/json

{
  "messages": [{"role": "user", "content": "hello"}],
  "stream": true
}
```

返回 SSE 格式，与上游 AI 提供商（OpenAI/Anthropic）的原生格式一致。

### 指定模型

```json
{
  "messages": [...],
  "model": "deepseek-v4-flash"
}
```

不传 `model` 则使用默认模型。

## 通用日志接口

外部子系统通过签名验证上报日志。

### 签名算法

```
1. 拼接字符串：timestamp + nonce + slug + body
2. 使用 HMAC-SHA256(密钥, 拼接字符串) 计算签名
3. 请求头携带：
   X-Timestamp: 毫秒时间戳
   X-Nonce: 随机字符串
   X-Api-Slug: log
   X-Sign: 签名值
```

### 请求

```
POST /api/service/log
Content-Type: application/json

{
  "source": "life-simulator",
  "level": "info",
  "message": "用户创建了新游戏",
  "data": { "gameId": 123 },
  "timestamp": "2026-05-08T15:30:00Z"
}
```

- `source`（必填）：来源系统标识
- `level`（可选）：debug/info/warn/error，默认 info
- `message`（必填）：日志内容
- `data`（可选）：附加 JSON 数据
- `timestamp`（可选）：事件时间，不传用服务器时间

## AI 模型管理

后台「AI模型管理」页面配置 AI 提供商：

| 字段 | 说明 |
|------|------|
| name | 模型名称，如 "DeepSeek V4" |
| provider | 提供商标识：openai / anthropic |
| endpoint | API 地址（填 base_url 即可，自动补全路径） |
| model | 模型 ID，如 deepseek-v4-flash |
| api_key | 第三方 API Key（AES-256-CBC 加密存储） |
| temperature | 温度，默认 0.9 |
| max_tokens | 最大 token，默认 2000 |

### Endpoint 自动补全

- 如果 endpoint 已包含 `/chat/completions` 或 `/v1/messages`，直接使用
- 否则根据 provider 自动补全：
  - openai → 补 `/chat/completions`
  - anthropic → 补 `/v1/messages`

### 示例配置

| 提供商 | endpoint | model |
|--------|----------|-------|
| DeepSeek | `https://api.deepseek.com` | deepseek-v4-flash |
| OpenAI | `https://api.openai.com/v1` | gpt-4o |
| Anthropic | `https://api.anthropic.com` | claude-sonnet-4-20250514 |

## 默认角色

| 角色 | 权限 |
|------|------|
| super_admin | 全部权限（硬编码 SUPER_ADMIN_PERMS） |
| editor | dashboard、article、comment |
| viewer | dashboard |

> 默认管理员：`admin` / `admin123`（首次启动创建）

## 重要说明

1. **`sequelize.sync({ force: false })`** — 不会修改已有表结构。模型变更后需手动 ALTER TABLE 或 DROP 表（数据丢失）
2. **Sequelize JSON 字段** — 更新 JSON 字段时需用展开运算符 + `instance.changed('field', true)` 触发变更检测
3. **super_admin 权限** — 通过 `SUPER_ADMIN_PERMS` 硬编码数组控制，不依赖数据库
4. **API Key 加密** — 使用 AES-256-CBC（`AI_KEY_SECRET` 环境变量），更换密钥后需重新保存所有 AI 模型的 Key
5. **签名密钥** — API 的 `sign_secret` 在创建 `need_sign=1` 的接口时自动生成（64位 hex），在后台接口管理中查看
6. **AI 外部调用路由** — `/api/ai/external/chat` 位于 `requiredAuth` 中间件之前，只需 `X-API-Key` 不需 JWT
7. **body-parser 错误** — JSON 解析失败返回 400 而非 500（`entity.parse.failed` 检测）

## License

ISC
