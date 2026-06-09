# nayuyu.top

个人网站全栈项目，以玄学工具为核心，集八字排盘、紫微斗数、AI 命理解读于一体。前端 Vue3 + Element Plus，后端 Express 5 + Sequelize + MySQL。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3.5、Vue Router 4、Pinia、Element Plus、Axios、Sass |
| 构建工具 | Vite 8 |
| 后端 | Express 5、Sequelize 6、MySQL2、JWT、bcryptjs |
| 数据库 | MySQL 5.7+（utf8mb4） |
| AI 集成 | OpenAI / Anthropic / DeepSeek 兼容接口，Skill 知识库驱动 |

## 项目结构

```
nayuyu.top/
├── README.md                       # 项目说明
├── README-HERMES-DEPLOY.md         # Hermes 部署说明
├── docs/                           # 项目文档
│   ├── xuanxue-prd.md              # 玄学工具产品需求文档
│   ├── ziwei-prd.md                # 紫微斗数功能 PRD
│   ├── fengshui-plan.md            # 风水堪舆技术方案
│   ├── life-simulator-prd.md       # 人生模拟器 PRD
│   ├── backend-tasks.md            # 后端任务清单
│   ├── frontend-tasks.md           # 前端任务清单
│   └── 操作日志前端对接文档.md       # 日志对接文档
├── images/                         # 静态图片资源
│   └── ai-avatar.jpg               # AI 对话头像
├── deploy/                         # 部署相关
│   ├── DEPLOY.md                   # 部署文档
│   └── schema.sql                  # 数据库 Schema
├── web-dist/                       # 前端构建产物（gitignore）
│
├── server/                         # ========== 后端 ==========
│   ├── app.js                      # 入口：Express 初始化、数据库同步、菜单/角色/API 初始化
│   ├── .env                        # 环境变量（不入库）
│   │
│   ├── config/                     # 配置
│   │   ├── index.js                # 端口、数据库、JWT 配置（读 .env）
│   │   └── database.js             # Sequelize 实例、ensureDatabase()
│   │
│   ├── models/                     # Sequelize 模型（自动加载）
│   │   ├── index.js                # 模型自动注册 + 关联定义
│   │   ├── User.js                 # 用户（含玄学额度字段）
│   │   ├── Role.js                 # 角色（permissions JSON 数组）
│   │   ├── Article.js              # 文章
│   │   ├── Api.js                  # API 接口信息（含签名密钥）
│   │   ├── ApiLog.js               # 统一日志表
│   │   ├── Menu.js                 # 菜单
│   │   ├── Comment.js              # 评论
│   │   ├── Member.js               # 会员
│   │   ├── SiteConfig.js           # 站点配置（含内部 AI 配置）
│   │   ├── AiModel.js              # AI 模型（AES-256-CBC 加密存储 Key）
│   │   ├── AiApiKey.js             # AI API 密钥（SHA256 哈希 + 限流）
│   │   ├── BaziHistory.js          # 八字历史记录
│   │   ├── CardKey.js              # 卡密
│   │   ├── EmailCode.js            # 邮箱验证码
│   │   └── LifeGame.js             # 人生模拟器
│   │
│   ├── routes/                     # API 路由
│   │   ├── auth.js                 # 注册、登录、资料
│   │   ├── accounts.js             # 账号管理（admin）
│   │   ├── articles.js             # 文章 CRUD
│   │   ├── apis.js                 # API 接口管理
│   │   ├── comments.js             # 评论
│   │   ├── menus.js                # 菜单管理
│   │   ├── roles.js                # 角色管理
│   │   ├── members.js              # 会员管理
│   │   ├── siteConfig.js           # 站点配置
│   │   ├── dashboard.js            # 仪表盘统计
│   │   ├── logs.js                 # 日志查询
│   │   ├── ai.js                   # AI 外部调用 + 模型/密钥 CRUD
│   │   ├── skill.js                # Skill 知识库管理
│   │   ├── xuanxue.js              # 玄学工具路由（八字/紫微/梅花/六爻）
│   │   ├── life.js                 # 人生模拟器
│   │   ├── cardKeys.js             # 卡密管理
│   │   ├── email.js                # 邮箱验证码
│   │   ├── upload.js               # 文件上传
│   │   └── service.js              # 万年历 + 通用日志
│   │
│   ├── services/                   # 业务逻辑层
│   │   ├── baziService.js          # 八字排盘（1156行）+ 历史记录 CRUD + AI 会话
│   │   ├── ziweiService.js         # 紫微斗数排盘（339行）
│   │   ├── internalAiService.js    # 内部 AI 调用（Skill 加载 + 模型选择 + 限流）
│   │   ├── xuanxueAiContext.js     # 玄学 AI 上下文配置（Skill 路由表）
│   │   ├── xuanxueQuotaService.js  # 玄学工具额度管理
│   │   ├── aiService.js            # AI 外部调用服务
│   │   ├── calendarService.js      # 万年历
│   │   ├── emailService.js         # 邮件发送
│   │   ├── logService.js           # 统一日志
│   │   └── lifeTalents.js          # 人生模拟器天赋数据
│   │
│   ├── skills/                     # AI Skill 知识库（Markdown，按类别目录组织）
│   │   ├── bazi/                   # 八字技能
│   │   │   ├── qiangu-ziping.md   # 千古子平（主 Skill，新派命理）
│   │   │   └── references/        # 参考文档（8 个 .md）
│   │   │       ├── bazi-interpretation.md  # 八字解读规则
│   │   │       ├── bazi-structuring.md     # 八字结构化整理
│   │   │       ├── bazi-syx-method.md      # 新派方法
│   │   │       ├── 方法总纲.md              # 方法总纲
│   │   │       ├── 章节导航.md              # 章节导航
│   │   │       ├── 原书摘录.md              # 原书摘录
│   │   │       ├── 五行精纪摘录.md          # 五行精纪摘录
│   │   │       └── 兰台妙选摘录.md          # 兰台妙选摘录
│   │   ├── ziwei/                  # 紫微技能
│   │   │   └── 紫微斗数.md         # 紫微斗数规则（待完善）
│   │   ├── meihua/                 # 梅花技能（待开发）
│   │   └── liuyao/                 # 六爻技能（待开发）
│   │
│   └── middleware/                  # 中间件
│       ├── auth.js                 # JWT 认证
│       ├── admin.js                # 管理员权限
│       ├── permission.js           # 细粒度权限控制
│       ├── rateLimit.js            # 限流
│       └── verifySign.js           # API 签名验证
│
├── web/                            # ========== 前端 ==========
│   ├── vite.config.js              # Vite 配置（含 API 代理）
│   └── src/
│       ├── main.js                 # Vue 入口
│       ├── App.vue                 # 根组件
│       ├── router/
│       │   └── index.js            # 路由配置（前台 + 后台 + 移动端）
│       ├── stores/
│       │   └── user.js             # Pinia 用户状态管理
│       ├── api/                    # Axios 封装
│       │   ├── http.js             # Axios 实例（拦截器、token 注入）
│       │   └── index.js            # 接口定义（按模块分组）
│       ├── components/             # 公共组件
│       │   ├── CommentSection.vue   # 评论区组件
│       │   └── MobileXuanxueTabBar.vue  # 移动端玄学底部导航
│       │
│       ├── views/                  # 前台页面
│       │   ├── Home.vue            # 首页（文章列表、公告）
│       │   ├── About.vue           # 关于页
│       │   ├── auth/               # 认证
│       │   │   ├── Login.vue       # 登录
│       │   │   └── Register.vue    # 注册
│       │   ├── article/            # 文章
│       │   │   ├── List.vue        # 文章列表
│       │   │   └── Detail.vue      # 文章详情（Markdown 渲染 + 评论）
│       │   ├── api/                # 免费接口
│       │   │   ├── List.vue        # 接口列表
│       │   │   └── Detail.vue      # 接口详情（签名文档）
│       │   ├── bazi/
│       │   │   └── Index.vue       # 八字排盘（474行）
│       │   ├── ziwei/
│       │   │   └── Index.vue       # 紫微斗数（345行）
│       │   └── life/
│       │       └── Index.vue       # 人生模拟器
│       │
│       └── admin/                  # 后台管理
│           ├── App.vue             # 后台布局（侧边栏 + 顶栏）
│           └── views/              # 后台页面
│               ├── Dashboard.vue           # 仪表盘
│               ├── Articles.vue            # 文章管理
│               ├── Apis.vue                # 接口管理
│               ├── Comments.vue            # 评论管理
│               ├── Accounts.vue            # 账号管理
│               ├── Roles.vue               # 角色管理
│               ├── Menus.vue               # 菜单管理
│               ├── Members.vue             # 会员管理
│               ├── Config.vue              # 站点配置
│               ├── AIModels.vue            # AI 模型管理
│               ├── Skills.vue              # Skill 知识库管理
│               ├── Logs.vue                # 日志管理
│               ├── Bazi.vue                # 八字管理
│               ├── Xuanxue.vue             # 玄学管理
│               ├── XuanxueLogDetail.vue    # 玄学日志详情
│               ├── CardKeys.vue            # 卡密管理
│               ├── CardKeysUsed.vue        # 卡密核销记录
│               ├── EmailConfig.vue         # 邮箱配置
│               ├── Profile.vue             # 个人资料
│               ├── ChangePassword.vue      # 修改密码
│               ├── MyQuota.vue             # 我的额度
│               │                           # --- 移动端适配页面 ---
│               ├── BaziCreateMobile.vue         # 移动端新建八字
│               ├── XuanxueHomeMobile.vue        # 移动端玄学首页
│               ├── XuanxueHistoryMobile.vue     # 移动端历史记录
│               ├── XuanxueMeMobile.vue          # 移动端个人中心
│               ├── MyQuotaMobile.vue            # 移动端额度查看
│               ├── ChangePasswordMobile.vue     # 移动端修改密码
│               └── ProfileMobile.vue            # 移动端个人资料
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

    root /path/to/nayuyu.top/web/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
    }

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

项目使用 `sequelize.sync({ force: false })`，**不会自动修改已有的表结构**。模型定义变更需手动处理：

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
| 八字排盘 | /bazi | 输入出生信息 → 排盘 → AI 解读 → 追问对话 |
| 紫微斗数 | /ziwei | 输入出生信息 → 排盘 → 命盘解读（历史记录待补全） |
| 人生模拟器 | /life | 人生模拟游戏 |
| 登录/注册 | /login, /register | JWT 认证 |
| 关于 | /about | 站点介绍 |

### 后台管理（/admin）

| 模块 | 路径 | 权限标识 | 说明 |
|------|------|----------|------|
| 仪表盘 | /admin | dashboard | 统计概览 |
| 文章管理 | /admin/articles | article | 文章 CRUD |
| 接口管理 | /admin/apis | api | API CRUD、签名密钥 |
| 评论管理 | /admin/comments | comment | 评论审核 |
| 日志管理 | — | log | 分组菜单 |
| ├ API调用 | /admin/logs/api | log | API 调用日志 |
| ├ 玄学工具 | /admin/logs/xuanxue | log | 玄学使用日志 |
| ├ 管理操作 | /admin/logs/admin | log | 管理员操作日志 |
| └ 通用日志 | /admin/logs/external | log | 外部系统日志 |
| 权限管理 | — | — | 分组菜单 |
| ├ 账号管理 | /admin/accounts | account | 用户 CRUD |
| ├ 角色管理 | /admin/roles | role | 角色 CRUD |
| └ 菜单管理 | /admin/menus | menu | 菜单管理 |
| 玄学管理 | — | — | 分组菜单 |
| ├ 八字管理 | /admin/bazi | bazi | 八字历史 + AI 对话 |
| ├ 梅花解析 | /admin/meihua | meihua | 开发中 |
| ├ 六爻预测 | /admin/liuyao | liuyao | 开发中 |
| └ 紫微斗数 | /admin/ziwei | ziwei | 紫微排盘（历史待补全） |
| AI模型管理 | /admin/ai-models | ai_model | 模型配置 + 密钥 + Skill 路由 |
| Skill管理 | /admin/skills | ai_model | 查看/编辑 Skill 知识库 |
| 卡密管理 | /admin/card-keys | ai_model | 卡密生成、核销 |
| 会员管理 | /admin/members | member | 会员授权 |
| 站点配置 | /admin/config | config | 键值对（含内部 AI 配置） |

### 移动端适配

后台管理已适配移动端，独立页面包括：

| 页面 | 说明 |
|------|------|
| XuanxueHomeMobile | 玄学首页（排盘入口） |
| BaziCreateMobile | 新建八字排盘 |
| XuanxueHistoryMobile | 历史记录列表 |
| XuanxueMeMobile | 个人中心 |
| MyQuotaMobile | 额度查看 |
| ChangePasswordMobile | 修改密码 |

## 玄学工具（核心功能）

### 整体架构

```
用户输入出生信息
    ↓
Service 层排盘计算（纯后端，无 AI 调用）
    ↓
返回排盘结果 + 保存历史记录
    ↓
调用 AI 进行命理解读（internalAiService）
    ↓
加载对应 Skill 知识库（xuanxueAiContext → skills/ 目录）
    ↓
组装 system prompt（Skill 内容 + 模型 system_prompt）
    ↓
调用 AI 模型（OpenAI / Anthropic / DeepSeek 兼容接口）
    ↓
返回解读结果
    ↓
用户可追问（对话式，保存 ai_session 到历史记录）
```

### 八字排盘（✅ 已完成）

**功能完整度**：排盘 + 解读 + 追问 + 历史记录 + AI 对话保存

**后端**：`services/baziService.js`（1156行）

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/xuanxue/bazi/calculate` | POST | 排盘计算 + 保存历史 + 返回 historyId |
| `/api/xuanxue/bazi/structure` | POST | AI 结构化整理排盘数据 |
| `/api/xuanxue/bazi/history` | GET | 历史记录列表（分页） |
| `/api/xuanxue/bazi/history/:id` | GET | 历史详情（含 AI 对话上下文） |
| `/api/xuanxue/bazi/history/:id/session` | PUT | 保存 AI 对话上下文 |
| `/api/xuanxue/bazi/history/:id` | DELETE | 软删除历史记录 |

**排盘算法**：
- 四柱八字：天干地支、五行配色、十神、藏干+藏干十神、空亡、神煞（30+种）
- 五行分析：加权计算（月令加权 2.2）、身强/身弱、用神/喜神/忌神
- 大运流年：8段大运 + 流年干支 + 小运
- 阴阳历互转：阳历↔阴历（支持闰月）
- 真太阳时：根据经度修正时辰
- 命理解读：性格、事业、婚姻、健康、总评

**Skill 知识库**（`server/skills/bazi/`）：

| 文件 | 说明 |
|------|------|
| `qiangu-ziping.md` | 千古子平（主 Skill，新派命理） |
| `references/bazi-interpretation.md` | 八字解读规则 |
| `references/bazi-structuring.md` | 八字结构化整理 |
| `references/bazi-syx-method.md` | 新派方法 |
| `references/方法总纲.md` | 方法总纲 |
| `references/章节导航.md` | 章节导航 |
| `references/原书摘录.md` | 原书摘录 |
| `references/五行精纪摘录.md` | 五行精纪摘录 |
| `references/兰台妙选摘录.md` | 兰台妙选摘录 |

**AI 上下文路由**（`xuanxueAiContext.js`）：

| key | 说明 | 加载的 Skill 文件 |
|-----|------|------------------|
| `bazi_structuring` | 八字结构化整理 | `references/bazi-structuring.md` |
| `bazi_interpretation` | 八字命理解读 | 千古子平 + 全部 references |
| `qiangu_ziping` | 新派子平（legacy 兼容） | 千古子平 + 全部 references |

**额度管理**（`xuanxueQuotaService.js`）：
- 排盘额度：`xuanxue_daily_chart_limit`（每日排盘次数）
- 追问额度：`xuanxue_daily_followup_limit`（每日追问次数）
- 额度用尽返回 429 错误

### 紫微斗数（🟡 部分完成）

**功能完整度**：排盘 + 命盘解读（历史记录 + AI 追问待补全）

**后端**：`services/ziweiService.js`（339行）

| 接口 | 方法 | 说明 | 状态 |
|------|------|------|------|
| `/api/xuanxue/ziwei/calculate` | POST | 排盘计算 | ✅ |
| `/api/xuanxue/ziwei/history` | GET | 历史记录列表 | ❌ 待开发 |
| `/api/xuanxue/ziwei/history/:id` | GET | 历史详情 | ❌ 待开发 |
| `/api/xuanxue/ziwei/history/:id/session` | PUT | 保存 AI 对话 | ❌ 待开发 |
| `/api/xuanxue/ziwei/history/:id` | DELETE | 删除历史 | ❌ 待开发 |

**排盘算法**：
- 十二宫布局 + 十四主星 + 辅星 + 四化飞星 + 五行局 + 大限运势
- 命盘解读：命宫主星性格分析、事业方向、综合总评

**Skill 知识库**：`server/skills/ziwei/紫微斗数.md`（待完善）

### 梅花易数 / 六爻预测（❌ 待开发）

路由和菜单已创建，Skill 占位文件已存在，核心算法和前端页面待开发。

## AI 集成架构

### 内部 AI 调用流程

```
callInternalContextChat({ contextType, messages })
    ↓
1. resolveInternalContextConfig(contextType)
   → 从 SiteConfig 读取 internal_ai_config
   → 匹配 key + 检查 enabled
   → 回退到同 category 的其他 key
    ↓
2. loadContextSkill(contextType)
   → 从 xuanxueAiContext.js 获取 meta（files 列表）
   → 读取 server/skills/{category}/ 下的 Markdown 文件
   → 缓存（监听 mtime 变化自动刷新）
    ↓
3. selectModel(preferredModel, apiKey)
   → 优先级：指定模型 > apiKey.allowed_models 默认 > 全局默认 > 最先可用
    ↓
4. 组装请求
   → system prompt = Skill 内容 + 模型 system_prompt
   → 支持 OpenAI / Anthropic 两种 API 格式
    ↓
5. 调用 AI API + 更新 usage
   → 返回 { data, text, model, contextType }
```

### AI 模型管理

后台「AI模型管理」页面配置 AI 提供商：

| 字段 | 说明 |
|------|------|
| name | 模型名称，如 "DeepSeek V4" |
| provider | 提供商标识：openai / anthropic |
| endpoint | API 地址（自动补全路径） |
| model | 模型 ID，如 deepseek-v4-flash |
| api_key | 第三方 API Key（AES-256-CBC 加密存储） |
| temperature | 温度，默认 0.9 |
| max_tokens | 最大 token，默认 2000 |
| enable_thinking | 启用思维模式 |
| system_prompt | 模型级系统提示词 |
| is_default | 是否默认模型 |

### Endpoint 自动补全

- 如果 endpoint 已包含 `/chat/completions` 或 `/v1/messages`，直接使用
- 否则根据 provider 自动补全：
  - openai → 补 `/chat/completions`
  - anthropic → 补 `/v1/messages`

### 内部 AI 配置

通过站点配置 `internal_ai_config` 管理各 Skill 的 AI 绑定：

```json
{
  "xuanxue": [
    { "key": "bazi_interpretation", "api_key_id": 1, "model": "deepseek-v4-flash", "enabled": 1 },
    { "key": "ziwei", "api_key_id": 2, "model": "", "enabled": 1 }
  ]
}
```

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
| `/api/xuanxue` | 玄学工具 | 需 admin + 权限 |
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

```json
POST /api/service/log
{
  "source": "life-simulator",
  "level": "info",
  "message": "用户创建了新游戏",
  "data": { "gameId": 123 },
  "timestamp": "2026-05-08T15:30:00Z"
}
```

## 默认角色

| 角色 | 权限 |
|------|------|
| super_admin | 全部权限（硬编码 SUPER_ADMIN_PERMS） |
| editor | dashboard、article、comment |
| viewer | dashboard |

> 默认管理员：`admin` / `admin123`（首次启动创建）

## 重要说明

1. **`sequelize.sync({ force: false })`** — 不会修改已有表结构。模型变更后需手动 ALTER TABLE 或 DROP 表
2. **Sequelize JSON 字段** — 更新时需 `instance.changed('field', true)` 触发变更检测
3. **super_admin 权限** — 通过 `SUPER_ADMIN_PERMS` 硬编码数组控制
4. **API Key 加密** — AES-256-CBC（`AI_KEY_SECRET` 环境变量），更换密钥后需重新保存所有 Key
5. **签名密钥** — `need_sign=1` 的接口自动生成 64位 hex `sign_secret`
6. **AI 外部调用** — `/api/ai/external/chat` 在 `requiredAuth` 之前，只需 X-API-Key
7. **body-parser 错误** — JSON 解析失败返回 400（`entity.parse.failed` 检测）
8. **Skill 热更新** — Skill 文件有 mtime 缓存，修改 Markdown 后自动生效，无需重启
9. **AI 上下文回退** — 指定 contextType 未匹配时，自动回退到同 category 其他已启用配置
10. **额度管理** — 排盘和追问分别有独立的每日额度限制（User 模型字段）

## 开发状态

| 模块 | 状态 | 说明 |
|------|------|------|
| 八字排盘 | ✅ 完成 | 排盘 + AI 解读 + 追问 + 历史记录 |
| 紫微斗数 | 🟡 部分完成 | 排盘已实现，缺历史记录 + AI 追问 + Skill 完善 |
| 梅花易数 | ❌ 待开发 | Skill 占位 + 菜单已创建 |
| 六爻预测 | ❌ 待开发 | Skill 占位 + 菜单已创建 |
| 风水堪舆 | 📋 规划中 | 图片识别 + AI 风水分析 |
| 时辰反推 | 📋 规划中 | 未知时辰时的 AI 轮询反推 |

## License

ISC
