# 紫微斗数功能规格文档（PRD）

> **文档版本**: v1.0  
> **撰写日期**: 2026-06-09  
> **参考文档**: `xuanxue-prd.md`、`baziService.js`、`ziweiService.js`  
> **产品目标**: 补全紫微斗数历史记录功能，与八字解析对齐，形成完整的玄学工具矩阵

---

## 一、产品概述

### 1.1 功能定位

紫微斗数是中国传统命理学的重要分支，以"命宫十二宫"为核心，通过星曜组合、四化飞星、大限流年推算人生运势。本功能为用户提供：

- **完整排盘**：自动计算命宫、身宫、十二宫星曜分布
- **大限运势**：10年一步大限，展示各宫吉凶变化
- **智能解读**：AI 分析命宫主星、格局、事业、感情等维度
- **历史管理**：保存命盘记录，支持回顾对比（**本次新增**）

### 1.2 用户价值

| 用户类型 | 核心价值 |
|---------|---------|
| 命理爱好者 | 快速排盘，学习星曜组合与格局 |
| 深度用户 | 保存多张命盘，对比分析（如家人、客户） |
| 移动端用户 | 手机端便捷查看命盘与解读 |

### 1.3 业务范围

**包含（In-scope）**：
- 紫微斗数排盘计算（已上线）
- 命宫十二宫可视化（已上线）
- 大限运势展示（已上线）
- **历史记录存储与查看（本次新增）**
- **AI 对话上下文保存（本次新增）**

**不包含（Out-of-scope）**：
- 流年飞星（后续版本）
- 紫微高级技法（叠忌、暗合等，后续版本）
- 多人合盘（后续版本）

---

## 二、用户故事（User Stories）

### 2.1 核心用户故事

| 编号 | 角色 | 需求 | 价值 |
|------|------|------|------|
| US-001 | 新用户 | 输入出生信息，获取紫微命盘 | 了解自己的命宫主星与基本格局 |
| US-002 | 新用户 | 查看命盘解读（性格、事业、感情） | 快速理解命盘含义 |
| US-003 | 回头用户 | 查看历史命盘列表 | 快速找到之前算过的命盘 |
| US-004 | 回头用户 | 查看历史命盘详情（含AI对话） | 回顾之前的AI解读与提问 |
| US-005 | 回头用户 | 删除错误的命盘记录 | 保持记录列表整洁 |
| US-006 | 移动端用户 | 在手机上查看命盘与历史 | 随时随地查看 |

### 2.2 优先级排序

**Must Have（P0）**：
- US-001：排盘计算（已上线）
- US-002：命盘解读（已上线）
- US-003：历史记录列表（本次新增）
- US-004：历史记录详情（本次新增）

**Should Have（P1）**：
- US-005：删除历史记录（本次新增）
- US-006：移动端适配（已部分支持）

**Nice to Have（P2）**：
- 命盘分享功能
- 命盘对比功能

---

## 三、功能需求（Functional Requirements）

### 3.1 排盘计算（已上线，本次优化）

#### 3.1.1 输入参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | String | 否 | 姓名（用于记录标识） |
| `gender` | String | 是 | "男" 或 "女"（影响大限顺逆） |
| `birthType` | String | 是 | 固定为 "solar"（紫微斗数只用阳历） |
| `year` | Number | 是 | 出生年（阳历） |
| `month` | Number | 是 | 出生月（阳历） |
| `day` | Number | 是 | 出生日（阳历） |
| `hour` | Number | 是 | 出生时辰（24小时制） |
| `minute` | Number | 否 | 出生分钟（用于真太阳时修正） |
| `longitude` | Number | 否 | 经度（默认120，用于真太阳时） |

#### 3.1.2 输出字段

**四柱信息**：
- `yearGanZhi`：年干支（如"甲辰"）
- `mingGong`：命宫地支（如"寅"）
- `shenGong`：身宫地支（如"午"）
- `wuxingJu`：五行局（如"水2局"）

**命盘数据（`gongData` 数组）**：
```json
[
  {
    "gongIndex": 0,
    "gongName": "命宫",
    "gongZhi": "寅",
    "gongGan": "甲",
    "ganZhi": "甲寅",
    "isMingGong": true,
    "isShenGong": false,
    "stars": [
      { "name": "紫微", "hua": "禄", "type": "ziwei" },
      { "name": "火星", "hua": null, "type": "fu" }
    ]
  },
  // ... 共12个宫位
]
```

**大限数据（`daxian` 数组）**：
```json
[
  {
    "gongIdx": 0,
    "gongName": "命宫",
    "gongZhi": "寅",
    "startAge": 4,
    "endAge": 13,
    "startYear": 1996,
    "endYear": 2005
  },
  // ... 共12步大限
]
```

**命理解读（`interpretation`）**：
```json
{
  "personality": "命宫紫微，为人有领导力...",
  "career": "适合管理层、企业高管...",
  "summary": "命宫紫微坐守，五行水2局..."
}
```

#### 3.1.3 算法逻辑（已验证）

- **命宫计算**：`命宫 = (14 - 生月 - 时辰) % 12`（公式已验证）
- **五行局**：根据命宫干支纳音确定（如甲寅为"水2局"）
- **紫微星位置**：根据生日与五行局查表（`ceil(day/ju) - 1`）
- **天府星位置**：与紫微星对称（`(4 - ziweiPos + 12) % 12`）
- **辅星布局**：文昌、文曲、左辅、右弼、禄存、擎羊、陀罗、天马（公式已验证）
- **四化飞星**：根据年干确定（如甲年：廉贞化禄、破军化权、武曲化科、太阳化忌）

### 3.2 历史记录（本次新增）

#### 3.2.1 数据库设计

**方案选择**：新建 `ziwei_history` 表（与 `bazi_history` 分离，便于后续扩展）

```sql
CREATE TABLE ziwei_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NULL COMMENT '用户ID（未登录为NULL）',
  name VARCHAR(50) NULL COMMENT '姓名',
  gender VARCHAR(10) NOT NULL COMMENT '男/女',
  
  -- 出生信息
  solar_year INT NOT NULL,
  solar_month INT NOT NULL,
  solar_day INT NOT NULL,
  solar_hour INT NOT NULL,
  solar_minute INT DEFAULT 0,
  true_solar_hour INT NULL COMMENT '真太阳时（时辰）',
  
  -- 排盘结果（核心字段，避免每次重新计算）
  year_gan_zhi VARCHAR(10) NULL,
  ming_gong_zhi VARCHAR(10) NULL COMMENT '命宫地支',
  shen_gong_zhi VARCHAR(10) NULL COMMENT '身宫地支',
  wuxing_ju VARCHAR(20) NULL COMMENT '五行局',
  ziwei_pos INT NULL COMMENT '紫微星所在宫位索引',
  tianfu_pos INT NULL COMMENT '天府星所在宫位索引',
  
  -- 十二宫数据（JSON存储）
  gong_data JSON NOT NULL COMMENT '十二宫星曜分布',
  daxian_data JSON NOT NULL COMMENT '大限数据',
  interpretation JSON NULL COMMENT '命理解读',
  
  -- AI对话上下文（JSON存储）
  ai_session JSON NULL COMMENT 'AI对话历史',
  
  -- 审计字段
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL COMMENT '软删除时间',
  
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at),
  INDEX idx_deleted_at (deleted_at)
);
```

**与 `bazi_history` 的对比**：

| 字段 | 八字表 | 紫微表 | 说明 |
|------|--------|--------|------|
| 排盘核心 | `year_gan`, `month_gan` 等 | `gong_data` (JSON) | 八字用关系型字段，紫微用JSON（星曜结构复杂） |
| AI上下文 | `ai_session` (JSON) | `ai_session` (JSON) | 一致 |
| 软删除 | `deleted_at` | `deleted_at` | 一致 |

#### 3.2.2 后端接口

**新增接口**（对标八字接口设计）：

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 排盘计算 | `POST` | `/api/xuanxue/ziwei/calculate` | 已有，需**增加保存历史逻辑** |
| 历史列表 | `GET` | `/api/xuanxue/ziwei/history` | 新增 |
| 历史详情 | `GET` | `/api/xuanxue/ziwei/history/:id` | 新增 |
| 保存AI对话 | `POST` | `/api/xuanxue/ziwei/history/:id/session` | 新增 |
| 删除记录 | `DELETE` | `/api/xuanxue/ziwei/history/:id` | 新增 |

**接口详细设计**：

---

**1. 排盘计算（修改现有接口）**

`POST /api/xuanxue/ziwei/calculate`

**请求体**（不变）：
```json
{
  "birthType": "solar",
  "year": 1992,
  "month": 8,
  "day": 15,
  "hour": 14,
  "minute": 30,
  "longitude": 120,
  "name": "张三",
  "gender": "男"
}
```

**响应体**（**新增 `historyId` 字段**）：
```json
{
  "code": 200,
  "data": {
    "historyId": 123,   // 新增：历史记录ID
    "name": "张三",
    "gender": "男",
    "solar": { "year": 1992, "month": 8, "day": 15, "hour": 14, "minute": 30 },
    "mingGong": { "zhi": "寅", "name": "命宫" },
    "shenGong": { "zhi": "午", "name": "身宫" },
    "wuxingJu": { "wuxing": "水", "ju": 2, "label": "水2局" },
    "gongData": [ ... ],
    "daxian": [ ... ],
    "interpretation": { ... }
  }
}
```

**后端改动**（`ziweiService.js`）：
```javascript
// 在 calculate 函数末尾，res.json 之前，增加：
const history = await db.ZiweiHistory.create({
  user_id: req.user?.id || null,
  name,
  gender,
  solar_year: solarYear,
  solar_month: solarMonth,
  solar_day: solarDay,
  solar_hour: parseInt(hour),
  solar_minute: parseInt(minute),
  true_solar_hour: adjHour,
  year_gan_zhi: yearGan + DI_ZHI[yearGZ.zhiIndex],
  ming_gong_zhi: DI_ZHI[mingGong],
  shen_gong_zhi: DI_ZHI[shenGong],
  wuxing_ju: `${wx}${ju}局`,
  ziwei_pos: ziweiPos,
  tianfu_pos: tianfuPos,
  gong_data: JSON.stringify(gongData),
  daxian_data: JSON.stringify(daxian),
  interpretation: JSON.stringify(interpretation),
});
result.historyId = history.id;
```

---

**2. 历史记录列表**

`GET /api/xuanxue/ziwei/history?page=1&pageSize=20`

**响应体**：
```json
{
  "code": 200,
  "data": {
    "list": [
      {
        "id": 123,
        "name": "张三",
        "gender": "男",
        "birthDate": "1992-08-15",
        "yearGanZhi": "壬申",
        "mingGong": "寅",
        "wuxingJu": "水2局",
        "createdAt": "2026-06-09T13:45:00",
        "messageCount": 3  // AI对话条数
      }
    ],
    "total": 25,
    "page": 1,
    "pageSize": 20
  }
}
```

---

**3. 历史记录详情**

`GET /api/xuanxue/ziwei/history/:id`

**响应体**：
```json
{
  "code": 200,
  "data": {
    "id": 123,
    "name": "张三",
    "gender": "男",
    "solar": { "year": 1992, "month": 8, "day": 15, "hour": 14, "minute": 30 },
    "mingGong": { "zhi": "寅", "name": "命宫" },
    "shenGong": { "zhi": "午", "name": "身宫" },
    "wuxingJu": { "wuxing": "水", "ju": 2, "label": "水2局" },
    "gongData": [ ... ],  // 直接复用排盘计算的gongData
    "daxian": [ ... ],
    "interpretation": { ... },
    "aiSession": {
      "displayMessages": [
        { "role": "user", "content": "我的事业运如何？" },
        { "role": "assistant", "content": "根据您的命盘，命宫紫微..." }
      ]
    },
    "createdAt": "2026-06-09T13:45:00"
  }
}
```

---

**4. 保存AI对话**

`POST /api/xuanxue/ziwei/history/:id/session`

**请求体**：
```json
{
  "session": {
    "displayMessages": [
      { "role": "user", "content": "我的事业运如何？" },
      { "role": "assistant", "content": "根据您的命盘..." }
    ]
  }
}
```

**响应体**：
```json
{
  "code": 200,
  "msg": "保存成功"
}
```

---

**5. 删除记录**

`DELETE /api/xuanxue/ziwei/history/:id`

**响应体**：
```json
{
  "code": 200,
  "msg": "删除成功"
}
```

**注意**：软删除（设置 `deleted_at` 字段，不从数据库物理删除）

#### 3.2.3 前端页面（本次新增）

**现有页面**：`web/src/views/ziwei/Index.vue`（345行）

**需要增加**：
1. **历史命盘Tab**：在现有"排盘结果"旁新增"历史命盘"Tab
2. **历史列表**：展示所有保存的命盘记录
3. **查看详情**：点击历史记录，回显命盘与AI对话
4. **删除功能**：每条记录旁有删除按钮

**页面结构设计**：

```
┌─────────────────────────────────────────┐
│          紫微斗数                         │
│                                         │
│  ┌─ Tab导航 ────────────────────────┐  │
│  │ 排盘输入 | 排盘结果 | 历史命盘    │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌─ 历史命盘列表 ────────────────────┐  │
│  │ [搜索框：按姓名搜索]               │  │
│  │                                   │  │
│  │ ● 张三 - 男 - 1992-08-15        │  │
│  │   壬申年 · 命宫寅 · 水2局         │  │
│  │   3条对话 · 2026-06-09 13:45    │  │
│  │   [查看] [删除]                   │  │
│  │                                   │  │
│  │ ● 李四 - 女 - 1988-03-22        │  │
│  │   ...                            │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌─ 分页 ───────────────────────────┐  │
│  │ < 1 2 3 4 5 >                   │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**查看详情交互**：
- 点击"查看"按钮 → 路由跳转到 `/ziwei?historyId=123`
- 页面加载时，根据 `historyId` 从后端获取历史详情
- 回显命盘（复用现有排盘结果展示组件）
- 回显AI对话（从 `aiSession` 字段恢复）

---

## 四、非功能需求（Non-Functional Requirements）

### 4.1 性能要求

| 指标 | 目标值 | 说明 |
|------|--------|------|
| 排盘计算响应时间 | < 500ms | 纯后端计算，不含AI调用 |
| 历史列表加载 | < 1s | 分页查询，每页20条 |
| 历史详情加载 | < 1s | 直接读取数据库，无需重新计算 |

### 4.2 兼容性

- **浏览器**：Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **移动端**：适配 iOS Safari、Android Chrome（现有页面已部分适配）
- **分辨率**：最小 375px 宽度（iPhone SE）

### 4.3 安全性

- **用户隔离**：用户只能查看/删除自己的历史记录（`user_id` 校验）
- **未登录用户**：允许使用，但历史记录绑定设备（后续版本可绑定账号）
- **SQL注入防护**：使用 Sequelize ORM，参数化查询
- **XSS防护**：前端渲染时使用 `v-text` 或 `{{ }}`（Vue自动转义）

### 4.4 数据保留

- **软删除**：删除记录后，数据保留30天（可恢复）
- **长期存储**：30天后物理删除（定时任务清理）
- **匿名用户**：未登录用户的历史记录保留7天

---

## 五、指标体系（Metrics & Tracking）

### 5.1 核心指标

| 指标 | 定义 | 目标值 |
|------|------|--------|
| **排盘成功率** | 成功排盘数 / 总排盘请求数 | > 95% |
| **历史保存率** | 保存历史数 / 总排盘数 | > 60% |
| **历史查看率** | 查看历史数 / 保存历史数 | > 40% |
| **AI对话率** | 发起AI对话的命盘数 / 总命盘数 | > 30% |

### 5.2 埋点设计

| 事件 | 触发时机 | 参数 |
|------|----------|------|
| `ziwei_calculate` | 排盘计算成功 | `name`, `gender`, `solar_date`, `history_id` |
| `ziwei_history_view` | 查看历史列表 | `page`, `page_size` |
| `ziwei_history_detail` | 查看历史详情 | `history_id` |
| `ziwei_history_delete` | 删除历史记录 | `history_id` |
| `ziwei_ai_chat` | AI对话 | `history_id`, `message_count` |

---

## 六、开发排期（Estimation）

### 6.1 任务拆解

| 任务编号 | 任务内容 | 预估工时 | 负责人 | 依赖 |
|---------|---------|---------|--------|------|
| T001 | 数据库迁移：创建 `ziwei_history` 表 | 0.5h | 后端 | 无 |
| T002 | 后端：修改 `calculate` 接口，增加保存历史逻辑 | 1h | 后端 | T001 |
| T003 | 后端：新增 `getHistory` 接口（历史列表） | 1h | 后端 | T001 |
| T004 | 后端：新增 `getHistoryDetail` 接口（历史详情） | 1h | 后端 | T001 |
| T005 | 后端：新增 `saveSession` 接口（保存AI对话） | 1h | 后端 | T001 |
| T006 | 后端：新增 `deleteHistory` 接口（删除记录） | 0.5h | 后端 | T001 |
| T007 | 前端：新增"历史命盘"Tab页 | 2h | 前端 | T003 |
| T008 | 前端：历史列表展示与分页 | 1.5h | 前端 | T003 |
| T009 | 前端：查看历史详情（回显命盘+AI对话） | 2h | 前端 | T004, T005 |
| T010 | 前端：删除历史记录功能 | 0.5h | 前端 | T006 |
| T011 | 联调测试 | 2h | 测试 | T002-T010 |
| T012 | 部署上线 | 0.5h | 运维 | T011 |

**总预估工时**：14.5h

### 6.2 里程碑

| 里程碑 | 内容 | 预计完成时间 |
|--------|------|--------------|
| M1 | 后端接口开发完成 | Day 2 |
| M2 | 前端页面开发完成 | Day 4 |
| M3 | 联调测试通过 | Day 5 |
| M4 | 上线发布 | Day 6 |

---

## 七、风险与应对（Risks & Mitigation）

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| **数据迁移失败** | 无法保存历史记录 | 提前在测试环境验证迁移脚本；上线前备份数据库 |
| **现有排盘计算有误** | 保存的历史记录不准确 | 在保存前增加校验逻辑（与已知正确命盘对比） |
| **前端页面复杂度高** | 开发工期延长 | 复用现有八字历史页面组件（如分页、删除确认对话框） |
| **AI对话上下文过大** | 数据库字段溢出 | `ai_session` 字段限制为 JSON，只保留最近50条对话 |
| **移动端适配问题** | 用户体验下降 | 参考现有八字页面移动端适配方案 |

---

## 八、验收标准（Acceptance Criteria）

### 8.1 功能验收

**排盘计算**：
- [ ] 输入合法出生信息，返回完整命盘数据
- [ ] 排盘成功后，自动保存历史记录（返回 `historyId`）
- [ ] 排盘失败时，不保存历史记录

**历史记录列表**：
- [ ] 分页展示历史记录（每页20条）
- [ ] 支持按姓名搜索
- [ ] 显示每条记录的关键信息（姓名、性别、出生日期、命宫、五行局、对话条数）

**历史记录详情**：
- [ ] 点击查看，完整回显命盘（十二宫、大限、解读）
- [ ] 回显AI对话上下文
- [ ] 未登录用户只能查看自己的记录（通过 `user_id` 或设备ID校验）

**删除功能**：
- [ ] 软删除（数据库中 `deleted_at` 字段有值）
- [ ] 删除后，列表不再显示该记录
- [ ] 删除后，详情页返回404

### 8.2 性能验收

- [ ] 排盘计算响应时间 < 500ms（100次测试平均值）
- [ ] 历史列表加载时间 < 1s（100条数据）
- [ ] 历史详情加载时间 < 1s

### 8.3 兼容性验收

- [ ] Chrome、Firefox、Safari、Edge 最新版本正常运行
- [ ] iPhone SE (375px) 及以上分辨率正常显示
- [ ] 移动端触摸操作流畅（滑动、点击）

---

## 九、附录（Appendix）

### 9.1 参考资料

- **现有实现**：
  - `server/services/ziweiService.js`（335行，排盘计算逻辑）
  - `server/services/baziService.js`（1130行，参考八字实现）
  - `web/src/views/bazi/Index.vue`（474行，参考八字前端）
  - `web/src/views/ziwei/Index.vue`（345行，现有紫微前端）

- **产品文档**：
  - `docs/xuanxue-prd.md`（玄学世界总PRD）
  - `docs/life-simulator-prd.md`（人生模拟器PRD，参考文档结构）

- **数据库**：
  - `deploy/schema.sql`（数据库表结构）

### 9.2 紫微斗数核心概念速查

| 术语 | 说明 |
|------|------|
| **命宫** | 十二宫之首，代表命主性格、天赋、先天运势 |
| **身宫** | 后天运势宫位，与命宫同宫或对冲 |
| **十二宫** | 命宫、兄弟、夫妻、子女、财帛、疾厄、迁移、交友、官禄、田宅、福德、父母 |
| **五行局** | 水2局、木3局、金4局、土5局、火6局（决定紫微星位置） |
| **紫微星** | 北斗主星，代表领导力、权威 |
| **天府星** | 南斗主星，代表财富、稳定 |
| **四化** | 化禄（吉）、化权（吉）、化科（吉）、化忌（凶） |
| **大限** | 10年一步，从命宫起，顺逆看性别与年干阴阳 |

---

**文档结束**

> **变更日志**：
> - 2026-06-09：初版发布（v1.0）
