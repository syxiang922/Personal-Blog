# nayuyu.top 部署说明

## 环境要求

- Node.js >= 18
- MySQL >= 5.7
- Nginx（或其他 Web 服务器）

## 目录结构

```
nayuyu.top/
├── server/          # 后端代码
│   ├── .env         # 环境配置（需创建）
│   ├── app.js       # 入口文件
│   ├── config/      # 配置
│   ├── controllers/ # 控制器
│   ├── middleware/   # 中间件
│   ├── models/      # 数据模型
│   ├── routes/      # 路由
│   └── services/    # 服务
├── web/
│   └── dist/        # 前端打包产物（直接部署到 Nginx）
└── deploy/
    ├── schema.sql   # 数据库表结构
    └── .env.example # 环境配置模板
```

## 部署步骤

### 1. 数据库

```bash
# 登录 MySQL，执行建表脚本
mysql -u root -p < deploy/schema.sql
```

### 2. 后端

```bash
cd server

# 复制并修改环境配置
cp ../deploy/.env.example .env
# 编辑 .env 填入实际的数据库密码和 JWT 密钥

# 安装依赖
npm install --production

# 启动（生产环境建议用 PM2）
node app.js

# 或用 PM2 守护进程
npm install -g pm2
pm2 start app.js --name nayuyu
pm2 save
```

### 3. 前端

将 `web/dist/` 目录下的所有文件部署到 Nginx 的网站根目录。

### 4. Nginx 配置参考

```nginx
server {
    listen 80;
    server_name nayuyu.top;

    # 前端静态文件
    root /path/to/web/dist;
    index index.html;

    # index.html 禁用缓存，确保用户始终加载最新版本
    location = /index.html {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires 0;
    }

    # 静态资源（带 hash 的 JS/CSS）长缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # 时辰反推等 AI 接口耗时较长，需要增大超时
        proxy_connect_timeout 300s;
        proxy_send_timeout 360s;
        proxy_read_timeout 360s;
    }

    # 上传文件
    location /uploads/ {
        proxy_pass http://127.0.0.1:3000/uploads/;
    }
}
```

## 默认管理员账号

- 用户名: `admin`
- 密码: `admin123`

**请登录后立即修改密码！**
