-- =============================================
-- nayuyu.top 数据库表结构
-- 数据库: MySQL 5.7+ / 8.0+
-- 字符集: utf8mb4
-- =============================================

CREATE DATABASE IF NOT EXISTS `myweb` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `myweb`;

-- 角色表
CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL UNIQUE COMMENT '角色标识',
  `display_name` VARCHAR(100) NOT NULL COMMENT '角色名称',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '描述',
  `permissions` JSON DEFAULT NULL COMMENT '权限列表',
  `status` TINYINT DEFAULT 1 COMMENT '状态 1启用 0禁用',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) DEFAULT NULL UNIQUE COMMENT '用户名',
  `password` VARCHAR(255) DEFAULT NULL COMMENT '密码(bcrypt)',
  `nickname` VARCHAR(50) NOT NULL COMMENT '昵称',
  `avatar` VARCHAR(500) DEFAULT NULL COMMENT '头像',
  `phone` VARCHAR(20) DEFAULT NULL UNIQUE COMMENT '手机号',
  `email` VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
  `qq_openid` VARCHAR(100) DEFAULT NULL UNIQUE COMMENT 'QQ OpenID',
  `wechat_openid` VARCHAR(100) DEFAULT NULL UNIQUE COMMENT '微信 OpenID',
  `role_id` INT DEFAULT NULL COMMENT '角色ID',
  `status` TINYINT DEFAULT 1 COMMENT '状态 1正常 0禁用',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_role_id` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 文章表
CREATE TABLE IF NOT EXISTS `articles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL COMMENT '标题',
  `summary` VARCHAR(500) DEFAULT NULL COMMENT '摘要',
  `content` LONGTEXT NOT NULL COMMENT '内容',
  `cover` VARCHAR(500) DEFAULT NULL COMMENT '封面图',
  `category` VARCHAR(50) DEFAULT '默认' COMMENT '分类',
  `tags` VARCHAR(500) DEFAULT NULL COMMENT '标签',
  `is_published` TINYINT DEFAULT 0 COMMENT '发布状态',
  `view_count` INT DEFAULT 0 COMMENT '浏览量',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 接口表
CREATE TABLE IF NOT EXISTS `apis` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL COMMENT '接口名称',
  `slug` VARCHAR(100) NOT NULL UNIQUE COMMENT '接口标识',
  `description` TEXT DEFAULT NULL COMMENT '描述',
  `call_example` TEXT DEFAULT NULL COMMENT '调用示例',
  `purchase_info` TEXT DEFAULT NULL COMMENT '购买信息',
  `update_log` TEXT DEFAULT NULL COMMENT '更新日志',
  `method` VARCHAR(10) DEFAULT 'GET' COMMENT '请求方法',
  `endpoint` VARCHAR(500) DEFAULT NULL COMMENT '接口路径',
  `params_info` JSON DEFAULT NULL COMMENT '参数信息',
  `response_example` JSON DEFAULT NULL COMMENT '返回示例',
  `is_active` TINYINT DEFAULT 1 COMMENT '是否启用',
  `is_published` TINYINT DEFAULT 0 COMMENT '前台是否可见',
  `rate_limit` INT DEFAULT 1000 COMMENT '日调用限额',
  `need_auth` TINYINT DEFAULT 1 COMMENT '是否需要认证',
  `need_sign` TINYINT DEFAULT 0 COMMENT '是否需要签名',
  `sign_secret` VARCHAR(64) DEFAULT NULL COMMENT '签名密钥',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 评论表
CREATE TABLE IF NOT EXISTS `comments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '用户ID',
  `target_id` INT NOT NULL COMMENT '目标ID',
  `target_type` ENUM('article','api') NOT NULL COMMENT '目标类型',
  `content` TEXT NOT NULL COMMENT '评论内容',
  `parent_id` INT DEFAULT 0 COMMENT '父评论ID',
  `is_reply` TINYINT DEFAULT 0 COMMENT '是否回复',
  `status` TINYINT DEFAULT 1 COMMENT '状态 1正常 0隐藏',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 会员表
CREATE TABLE IF NOT EXISTS `members` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT DEFAULT NULL COMMENT '用户ID',
  `name` VARCHAR(100) NOT NULL COMMENT '名称',
  `ip` VARCHAR(50) NOT NULL COMMENT 'IP地址',
  `api_id` INT DEFAULT NULL COMMENT '绑定接口ID(NULL=全部)',
  `daily_limit` INT DEFAULT 5000 COMMENT '每日调用限制',
  `status` TINYINT DEFAULT 1 COMMENT '状态 1正常 0禁用',
  `expire_at` DATETIME DEFAULT NULL COMMENT '过期时间(NULL=永久)',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ip` (`ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 菜单表
CREATE TABLE IF NOT EXISTS `menus` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL COMMENT '菜单名称',
  `path` VARCHAR(200) NOT NULL DEFAULT '' COMMENT '路径',
  `icon` VARCHAR(100) DEFAULT NULL COMMENT '图标',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `is_visible` TINYINT DEFAULT 1 COMMENT '是否可见',
  `parent_id` INT DEFAULT 0 COMMENT '父菜单ID',
  `type` ENUM('front','admin') DEFAULT 'front' COMMENT '类型',
  `permission` VARCHAR(50) DEFAULT NULL COMMENT '权限标识',
  `is_group` TINYINT DEFAULT 0 COMMENT '是否分组',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 站点配置表
CREATE TABLE IF NOT EXISTS `site_configs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `key` VARCHAR(100) NOT NULL UNIQUE COMMENT '配置键',
  `value` LONGTEXT DEFAULT NULL COMMENT '配置值',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- API调用日志表
CREATE TABLE IF NOT EXISTS `api_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `api_id` INT DEFAULT NULL COMMENT '接口ID',
  `user_id` INT DEFAULT NULL COMMENT '用户ID',
  `type` VARCHAR(20) DEFAULT 'api' COMMENT '日志类型(api/xuanxue/admin/external)',
  `ip` VARCHAR(50) DEFAULT '' COMMENT 'IP地址',
  `request_params` TEXT DEFAULT NULL COMMENT '请求参数',
  `response_code` INT DEFAULT NULL COMMENT '响应码',
  `response_time` INT DEFAULT NULL COMMENT '响应时间(ms)',
  `user_agent` VARCHAR(500) DEFAULT NULL COMMENT 'User-Agent',
  `detail` TEXT DEFAULT NULL COMMENT '详情',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_api_id` (`api_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_type` (`type`),
  KEY `idx_createdAt` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- AI模型配置表
CREATE TABLE IF NOT EXISTS `ai_models` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL COMMENT '模型名称',
  `provider` VARCHAR(50) DEFAULT 'openai' COMMENT '提供商',
  `endpoint` VARCHAR(500) NOT NULL COMMENT 'API地址',
  `api_key_encrypted` TEXT DEFAULT NULL COMMENT '加密后的API Key',
  `model` VARCHAR(100) NOT NULL COMMENT '模型ID',
  `temperature` FLOAT DEFAULT 0.9 COMMENT '温度',
  `max_tokens` INT DEFAULT 2000 COMMENT '最大Token',
  `is_default` TINYINT DEFAULT 0 COMMENT '是否默认',
  `is_active` TINYINT DEFAULT 1 COMMENT '是否启用',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `system_prompt` LONGTEXT DEFAULT NULL COMMENT '系统提示词(Skill)',
  `enable_thinking` TINYINT DEFAULT 0 COMMENT '是否启用深度思考',
  `remark` VARCHAR(500) DEFAULT NULL COMMENT '备注',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- AI API密钥表
CREATE TABLE IF NOT EXISTS `ai_api_keys` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL COMMENT '密钥名称',
  `key_hash` VARCHAR(100) DEFAULT NULL UNIQUE COMMENT '密钥哈希',
  `key_prefix` VARCHAR(20) DEFAULT NULL COMMENT '密钥前缀',
  `allowed_models` JSON DEFAULT NULL COMMENT '允许的模型',
  `rate_limit_per_day` INT DEFAULT 100 COMMENT '每日限额',
  `total_limit` INT DEFAULT 0 COMMENT '总量限制(0=不限)',
  `is_active` TINYINT DEFAULT 1 COMMENT '是否启用',
  `expires_at` DATETIME DEFAULT NULL COMMENT '过期时间',
  `last_used_at` DATETIME DEFAULT NULL COMMENT '最后使用时间',
  `usage_count` INT DEFAULT 0 COMMENT '今日使用次数',
  `total_used` INT DEFAULT 0 COMMENT '累计使用次数',
  `remark` VARCHAR(500) DEFAULT NULL COMMENT '备注',
  `createdAt` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 八字历史记录表
CREATE TABLE IF NOT EXISTS `bazi_history` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) DEFAULT NULL COMMENT '姓名',
  `gender` VARCHAR(10) DEFAULT NULL COMMENT '性别',
  `birth_type` VARCHAR(10) DEFAULT NULL COMMENT '生日类型(阳历/阴历)',
  `solar_year` INT DEFAULT NULL COMMENT '阳历年',
  `solar_month` INT DEFAULT NULL COMMENT '阳历月',
  `solar_day` INT DEFAULT NULL COMMENT '阳历日',
  `solar_hour` INT DEFAULT NULL COMMENT '时',
  `solar_minute` INT DEFAULT NULL COMMENT '分',
  `lunar_year` INT DEFAULT NULL COMMENT '阴历年',
  `lunar_month` INT DEFAULT NULL COMMENT '阴历月',
  `lunar_day` INT DEFAULT NULL COMMENT '阴历日',
  `is_leap_month` TINYINT DEFAULT 0 COMMENT '是否闰月',
  `true_solar_time` VARCHAR(50) DEFAULT NULL COMMENT '真太阳时',
  `longitude` DECIMAL(10,6) DEFAULT NULL COMMENT '经度',
  `latitude` DECIMAL(10,6) DEFAULT NULL COMMENT '纬度',
  `region` VARCHAR(100) DEFAULT NULL COMMENT '地区',
  `year_gan` VARCHAR(2) DEFAULT NULL COMMENT '年天干',
  `year_zhi` VARCHAR(2) DEFAULT NULL COMMENT '年地支',
  `month_gan` VARCHAR(2) DEFAULT NULL COMMENT '月天干',
  `month_zhi` VARCHAR(2) DEFAULT NULL COMMENT '月地支',
  `day_gan` VARCHAR(2) DEFAULT NULL COMMENT '日天干',
  `day_zhi` VARCHAR(2) DEFAULT NULL COMMENT '日地支',
  `hour_gan` VARCHAR(2) DEFAULT NULL COMMENT '时天干',
  `hour_zhi` VARCHAR(2) DEFAULT NULL COMMENT '时地支',
  `year_kong` VARCHAR(10) DEFAULT NULL COMMENT '年空亡',
  `month_kong` VARCHAR(10) DEFAULT NULL COMMENT '月空亡',
  `day_kong` VARCHAR(10) DEFAULT NULL COMMENT '日空亡',
  `hour_kong` VARCHAR(10) DEFAULT NULL COMMENT '时空亡',
  `year_shensha` TEXT DEFAULT NULL COMMENT '年神煞JSON',
  `month_shensha` TEXT DEFAULT NULL COMMENT '月神煞JSON',
  `day_shensha` TEXT DEFAULT NULL COMMENT '日神煞JSON',
  `hour_shensha` TEXT DEFAULT NULL COMMENT '时神煞JSON',
  `user_id` INT DEFAULT NULL COMMENT '用户ID',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
