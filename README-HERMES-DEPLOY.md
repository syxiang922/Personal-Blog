# Hermes 部署说明

压缩包内容：

- `web-dist/`：前端生产构建产物，直接部署到 Nginx 站点根目录
- `server/`：后端运行代码，不含 `node_modules`、`.env`
- `deploy/`：数据库结构、环境变量模板、原始部署文档

建议部署顺序：

1. 将 `deploy/schema.sql` 导入 MySQL
2. 进入 `server/`
3. 复制 `../deploy/.env.example` 为 `.env`，填写数据库和 JWT 配置
4. 执行 `npm install --production`
5. 执行 `npm start`
6. 将 `web-dist/` 下文件部署到 Nginx 网站目录

Nginx 和 PM2 参考：

- 见 `deploy/DEPLOY.md`
