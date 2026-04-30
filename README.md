# nayuyu.top

个人网站全栈项目，前端 Vue3 + Element Plus，后端 Express + MySQL（Sequelize），提供文章管理、免费 API 接口、评论系统、权限管理、玄学工具（八字排盘、紫微斗数）、人生模拟器及后台管理等功能。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3、Vue Router、Pinia、Element Plus、Axios、Sass |
| 构建工具 | Vite 8、unplugin-auto-import、unplugin-vue-components |
| 后端 | Express 5、Sequelize 6、MySQL2、JWT、bcryptjs |
| 数据库 | MySQL（utf8mb4） |
| AI 服务 | 支持 OpenAI / Anthropic 兼容接口（MiniMax 等），用于人生模拟器 AI 事件生成 |

## 项目结构

```
nayuyu.top/
├── server/                  # 后端
│   ├── app.js               # 入口，初始化 Express、同步数据库、启动服务
│   ├── config/              # 配置（端口、数据库、JWT）
│   ├── models/              # Sequelize 模型
│   ├── controllers/         # 业务逻辑
│   ├── routes/              # 路由定义
│   ├── middleware/          # 中间件（JWT 认证、管理员鉴权、权限检查、IP 限流）
│   └── services/            # 服务层（万年历、八字排盘、紫微斗数、AI 调用、人生天赋）
├── web/                     # 前端
│   ├── src/
│   │   ├── views/           # 前台页面（首页、文章详情、API 列表/详情、关于、登录/注册、八字排盘、紫微斗数、人生模拟器）
│   │   ├── admin/           # 后台管理
│   │   ├── layouts/         # 前台布局
│   │   ├── components/      # 公共组件（评论区）
│   │   ├── stores/          # Pinia 状态管理
│   │   ├── api/             # Axios 封装及接口定义
│   │   └── router/          # 路由配置
│   └── vite.config.js       # Vite 配置（代理 /api → localhost:3000）
├── docs/                    # 项目文档
└── .gitignore
```

## 功能模块

- **用户系统** — 注册、登录（支持手机号/用户名）、JWT 认证、个人资料
- **权限管理系统**
  - 角色管理 — 创建/编辑角色，分配权限（dashboard、article、api、comment、menu、member、log、config、account、role、xuanxue、bazi、ziwei、meihua、liuyao）
  - 账号管理 — 用户 CRUD、重置密码、分配角色
  - 后台菜单动态渲染 — 根据用户权限自动显示侧边栏菜单
- **文章管理** — 文章 CRUD、分类、标签、浏览计数、封面
- **免费 API 接口** — API 信息展示、调用示例、参数说明、响应示例
  - 万年历接口 — 公历/农历互查、干支纪年、生肖、节气、节假日
- **玄学工具**
  - 八字排盘 — 支持阳历/阴历输入、真太阳时校正、四柱排盘、十神分析、五行统计、大运流年、神煞、命理解读（性格/事业/婚姻/健康）
  - 紫微斗数 — 命宫/身宫定位、主星排布（紫微星系/天府星系/辅星）、四化飞星、十二宫盘面、大限推算、命理解读
  - 梅花易数 — 开发中
  - 六爻预测 — 开发中
- **人生模拟器** — AI 驱动的人生模拟游戏
  - 多世界选择 — 现代都市、凡人修仙、八字世界
  - 天赋抽卡 — 随机抽取天赋，每日限重置
  - 属性分配 — 不同世界不同属性体系
  - AI 事件生成 — 根据选择和属性动态生成人生事件
  - 人生结算 — AI 生成总结、称号、评分、性格分析
  - 游戏历史 — 查看过往模拟记录
- **评论系统** — 文章/接口评论、回复、管理员审核
- **菜单管理** — 前台/后台菜单分离管理，支持权限标识
- **会员系统** — 按接口授权、设置每日调用上限、过期时间
- **调用日志** — 记录每次 API 调用的 IP、参数、响应码、耗时
- **站点配置** — 键值对形式的站点设置（含 AI 大模型配置）
- **IP 限流** — 基于 API 维度的每日调用次数限制

## 数据库模型

| 模型 | 说明 |
|------|------|
| User | 用户（支持 username/phone，关联 Role） |
| Role | 角色（包含 permissions JSON 权限数组） |
| Article | 文章 |
| Api | API 接口信息 |
| Comment | 评论（支持嵌套回复） |
| Menu | 菜单（type: front/admin，permission 权限标识） |
| Member | 会员（API 调用授权） |
| ApiLog | API 调用日志 |
| SiteConfig | 站点配置 |
| BaziHistory | 八字排盘历史记录 |
| LifeGame | 人生模拟器游戏存档 |

## 后台管理（/admin）

管理员登录后可访问，包含以下模块：

| 模块 | 路径 | 权限标识 |
|------|------|----------|
| 仪表盘 | /admin | dashboard |
| 文章管理 | /admin/articles | article |
| 接口管理 | /admin/apis | api |
| 评论管理 | /admin/comments | comment |
| 调用日志 | /admin/logs | log |
| 权限管理 | - | - |
| └ 账号管理 | /admin/accounts | account |
| └ 角色管理 | /admin/roles | role |
| └ 菜单管理 | /admin/menus | menu |
| └ 会员管理 | /admin/members | member |
| 玄学管理 | /admin/xuanxue | xuanxue |
| 站点配置 | /admin/config | config |

## 默认角色

| 角色 | 标识 | 权限 |
|------|------|------|
| 超级管理员 | super_admin | 全部权限（含玄学模块） |
| 编辑 | editor | dashboard、article、comment |
| 访客 | viewer | dashboard |

## 快速开始

### 环境要求

- Node.js >= 18
- MySQL >= 5.7

### 1. 配置数据库

在 `server/` 目录下创建 `.env` 文件：

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=myweb
DB_USER=root
DB_PASS=your_password
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
```

### 2. 启动后端

```bash
cd server
npm install
npm run dev
```

首次启动会自动：
- 创建数据库（如不存在）
- 同步数据库表结构
- 初始化前台菜单（首页、免费接口、玄学工具、关于）
- 初始化后台菜单（仪表盘、文章管理、接口管理、评论管理、调用日志、权限管理、玄学管理、会员管理、站点配置）
- 初始化默认角色（超级管理员、编辑、访客）
- 创建默认管理员账号

### 3. 启动前端

```bash
cd web
npm install
npm run dev
```

前端默认运行在 `http://localhost:5173`，通过 Vite 代理将 `/api` 请求转发到后端 `http://localhost:3000`。

### 4. 配置 AI（可选）

在后台【站点配置】中配置 AI 大模型参数，用于人生模拟器功能：

- `ai_config` 键值，JSON 格式：
  ```json
  {
    "endpoint": "https://api.minimaxi.com/v1/chat/completions",
    "apiKey": "your_api_key",
    "model": "MiniMax-M2.7",
    "temperature": 0.9,
    "maxTokens": 2000
  }
  ```

支持 OpenAI 兼容接口和 Anthropic 兼容接口（endpoint 包含 `/anthropic` 时自动切换）。

## API 路由一览

| 路径前缀 | 说明 | 认证 |
|----------|------|------|
| `/api/auth` | 注册、登录、获取资料 | 部分需要 |
| `/api/articles` | 文章 CRUD | 写操作需 admin |
| `/api/apis` | API 接口管理 | 写操作需 admin |
| `/api/comments` | 评论管理 | 写操作需登录 |
| `/api/menus` | 菜单管理 | 写操作需 admin |
| `/api/config` | 站点配置 | 写操作需 admin |
| `/api/logs` | 调用日志 | admin |
| `/api/members` | 会员管理 | admin |
| `/api/roles` | 角色管理 | admin |
| `/api/accounts` | 账号管理 | admin |
| `/api/xuanxue` | 玄学工具（八字排盘、紫微斗数、梅花易数、六爻） | 部分需要 |
| `/api/life` | 人生模拟器 | 历史记录需登录 |
| `/api/service/calendar` | 万年历接口 | 免费调用，IP 限流 |

## 八字排盘接口示例

```
POST /api/xuanxue/bazi/calculate
Body: { "birthType": "solar", "year": 2000, "month": 6, "day": 15, "hour": 10, "minute": 30, "longitude": 116.4, "latitude": 39.9, "gender": "男", "name": "张三" }
```

返回数据包含：四柱八字、十神、五行分析、大运流年、神煞、命理解读等。

## 紫微斗数接口示例

```
POST /api/xuanxue/ziwei/calculate
Body: { "birthType": "solar", "year": 2000, "month": 6, "day": 15, "hour": 10, "longitude": 116.4, "gender": "男", "name": "张三" }
```

返回数据包含：命宫身宫、十二宫盘面、主星辅星排布、四化飞星、大限、命理解读等。

## 生产部署

```bash
cd web
npm run build          # 构建前端到 web/dist/
cd ../server
npm start              # 生产模式启动后端
```

建议使用 Nginx 反向代理，将静态文件指向 `web/dist/`，API 请求转发到后端端口。

## License

ISC
