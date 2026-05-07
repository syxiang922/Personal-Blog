# AI人生模拟器 - 后端开发任务

## 任务记录

| 功能模块 | 功能描述 | 优先级 | 时间戳 | 完成状态 | 备注 |
|----------|----------|--------|--------|----------|------|
| 抽取天赋 | 三世界天赋池+三档概率抽取 | P0 | 2026-05-06 | ✅ 完成 | services/lifeTalents.js |
| 创建游戏 | 验证+存储游戏记录到数据库 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| AI生成初始背景 | 调用AI生成出生背景故事 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| AI生成事件 | 关键年龄触发AI生成人生事件 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| AI生成结局 | 游戏结束时调用AI生成总结评分 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| 历史记录 | 游戏历史列表/详情/删除 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| 重新开始 | 保留天赋属性重置游戏进度 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| 天赋重置 | 每日3次重置天赋机会 | P0 | 2026-05-06 | ✅ 完成 | controllers/lifeController.js |
| 日志扩展 | api_logs表增加type+detail字段，所有模块操作写入api_logs并标注type，GET /api/logs 接口支持 type 参数筛选 | P1 | 2026-05-06 | ✅ 完成 | models/ApiLog.js, services/logService.js |
| 天赋池优化 | 替换无趣天赋词，增加趣味性，调整稀有度概率为50%/35%/15% | P1 | 2026-05-07 | ✅ 完成 | services/lifeTalents.js |
| 事件优化 | 按年龄分段的丰富事件库+去重逻辑+属性变化绑定 | P1 | 2026-05-07 | ✅ 完成 | controllers/lifeController.js |
| AI提示词优化 | 约束选项年龄适配性，约束属性变化因果逻辑 | P1 | 2026-05-07 | ✅ 完成 | controllers/lifeController.js |
| AI性能优化A | 精简prompt，截断履历最近12条，加快生成速度 | P1 | 2026-05-07 | ✅ 完成 | controllers/lifeController.js |
| AI性能优化B | 流式输出（先出文字再逐步展示），提升感知速度 | P1 | - | ❌ 待开发 | 前端配合 |
| 紫微历史 | 补充历史记录API（列表/详情/删除） | P1 | - | ❌ 待开发 | 需新建ziwei_history表 |
| 梅花易数API | 起卦算法+AI解读接口 | P2 | - | ❌ 待开发 | 需新建meihuaService.js+meihuaHistory表 |
| 六爻预测API | 起卦算法+AI解读接口 | P2 | - | ❌ 待开发 | 需新建liuyaoService.js+liuyaoHistory表 |

---

## 任务看板

### ✅ 已完成

- 天赋池数据（三世界 × 三档稀有度）
- 抽取天赋接口（概率算法 + 防重复）
- 天赋重置接口（每日3次限制）
- 创建游戏接口（属性验证 + 数据库存储）
- AI生成初始背景接口
- AI推进事件接口（关键年龄触发 + 平滑过渡事件）
- 死亡判定（年龄>80/health<=0）
- AI生成结局接口（总结+称号+评分+性格分析）
- 历史记录（列表/详情/删除）
- 重新开始接口（保留天赋）
- LifeGame 模型定义
- **日志扩展** — api_logs 表新增 type(api/xuanxue/life/admin) 和 detail 字段
  - 所有 controller/service 增加日志埋点（auth/article/api/comment/menu/member/account/role/config/life/bazi/ziwei/service）
  - GET /api/logs 接口支持 type 参数筛选
  - GET /api/logs/stats 接口返回 typeStats 各类型统计

### ❌ 待开发

- **AI性能优化B** — 流式输出（SSE/chunked），AI逐字展示，提升感知速度
- **紫微斗数历史记录** — 补充 GET /api/xuanxue/ziwei/history 等接口，新建 ziwei_history 表

### ⚙️ 开发中

- 梅花易数服务 — services/ 目录下结构已规划，接口未完成
- 六爻预测服务 — services/ 目录下结构已规划，接口未完成

---

## 任务详情

### [已完成] 天赋池数据
- **模块**: services/lifeTalents.js
- **功能描述**: 三世界（modern/xianxia/bazi）各天赋池，普通/稀有/史诗三档，抽卡算法
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: services/lifeTalents.js
- **验收标准**: 三个世界天赋各15+15+15个，抽取不重复

### [已完成] 创建游戏接口
- **模块**: controllers/lifeController.js
- **功能描述**: 验证世界类型/性别/属性点总数，存储游戏到 life_games 表，角色名称固定为"你"
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/create
- **验收标准**: 属性点总数校验通过，gameId 返回正确

### [已完成] AI生成初始背景
- **模块**: controllers/lifeController.js
- **功能描述**: 调用 AI 服务生成角色出生背景（100字内），保存到 background 字段
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/init-story
- **验收标准**: 返回 background 字段，游戏记录中持久化

### [已完成] AI推进事件
- **模块**: controllers/lifeController.js
- **功能描述**: 根据用户选择调用 AI 生成结果和下一事件，平淡期自动生成跳过事件
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/choose
- **验收标准**: 返回 log/attrChange/timeline/nextEvent，触发死亡时 isFinished=true

### [已完成] AI生成结局
- **模块**: controllers/lifeController.js
- **功能描述**: 游戏结束时调用 AI 生成人生总结、称号、评分、性格分析
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/finish
- **验收标准**: 返回 summary/title_name/score/personality_analysis，已生成则直接返回缓存

### [已完成] 历史记录
- **模块**: controllers/lifeController.js
- **功能描述**: 已登录用户可查看/获取详情/删除游戏历史
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: GET /api/life/history, GET /api/life/history/:id, DELETE /api/life/history/:id
- **验收标准**: 仅返回当前用户记录，分页正常

### [已完成] 重新开始
- **模块**: controllers/lifeController.js
- **功能描述**: 保留原天赋/属性框架/bazi，重置 age/timeline/background/current_event
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/restart
- **验收标准**: 返回重置后的游戏数据，前端跳转回世界选择

### [已完成] 天赋重置
- **模块**: controllers/lifeController.js
- **功能描述**: 每日3次机会重新抽取天赋，次数存储在 SiteConfig 表
- **优先级**: P0
- **时间戳**: 2026-05-06
- **完成状态**: [x]
- **接口路径**: POST /api/life/reset-talents
- **验收标准**: 每日重置次数耗尽后拒绝，resetsRemaining=0

### [已完成] 日志扩展
- **模块**: models/ApiLog.js, services/logService.js, controllers/
- **功能描述**: api_logs 表增加 type(api/xuanxue/life/admin) 和 detail 字段，各模块调用时写入对应类型日志，GET /api/logs 接口支持 type 参数筛选
- **优先级**: P1
- **时间戳**: 2026-05-06 23:45
- **完成状态**: [x]
- **接口路径**: GET /api/logs?type=api|xuanxue|life|admin, GET /api/logs/stats
- **验收标准**: 八字/紫微/人生模拟/管理操作均能记录到日志，后台可按类型筛选查看
- **备注**: type 枚举：api(API调用)、xuanxue(八字/紫微)、life(AI人生模拟)、admin(后台管理操作)

### [已完成] 天赋池优化
- **模块**: services/lifeTalents.js
- **功能描述**: 移除无趣天赋（程序员命、政治嗅觉、法律头脑、军旅情怀、富二代），替换为趣味天赋（搞笑天赋、超级奶爸、人间清醒、社交牛人、人见人爱等）。稀有度概率调整为 common 50% / rare 35% / epic 15%
- **优先级**: P1
- **时间戳**: 2026-05-07
- **完成状态**: [x]
- **验收标准**: 三个世界天赋各15+15+15个，无冷门天赋，概率正确

### [已完成] 事件优化
- **模块**: controllers/lifeController.js
- **功能描述**: PLAIN_EVENTS 从简单文本改为按年龄段分段的丰富事件（modern 40+条、xianxia 24条、bazi 23条），每条事件绑定合理的属性变化。增加 usedEvents 去重集合，同一场游戏内事件不重复
- **优先级**: P1
- **时间戳**: 2026-05-07
- **完成状态**: [x]
- **验收标准**: 同一事件不重复出现，平滑年份有故事性，属性变化有因果

### [已完成] AI提示词优化
- **模块**: controllers/lifeController.js
- **功能描述**: 增加 AGE_CONSTRAINTS 约束规则：0-6岁无自主选择、7-12岁禁投资/创业/恋爱、13-17岁禁结婚/生子/购房、18+可涉及成人话题。属性变化因果：学习→intelligence、运动→health、赚钱→wealth等。统一 systemPrompt 为常量
- **优先级**: P1
- **时间戳**: 2026-05-07
- **完成状态**: [x]
- **验收标准**: AI生成选项符合年龄，属性变化有因果

### [已完成] AI性能优化A - 精简Prompt减少Token
- **模块**: controllers/lifeController.js
- **功能描述**: timeline 只传最近12条（非完整），systemPrompt 精简为常量，属性描述内联到一行，去除冗余worldHint重复拼接
- **优先级**: P1
- **时间戳**: 2026-05-07
- **完成状态**: [x]
- **验收标准**: prompt token数减少约40%，响应速度明显提升

### [待开发] AI性能优化B - 流式输出
- **模块**: 后端 aiService.js + 前端 life/Index.vue
- **功能描述**: 用户感知速度慢，可通过流式输出（Server-Sent Events 或 chunked transfer）改善体验：
  1. 后端支持流式输出接口：init-story 和 choose 接口改为 SSE 或 chunked，AI返回一个字前端立刻展示一个字
  2. 前端逐步展示：loading状态从"AI正在生成..."改为逐字展示效果
  3. 选项可分步加载：事件标题和描述先出，选项后加载
  4. 进度提示：展示"正在思考第X个选项..."等分阶段提示
- **优先级**: P1
- **时间戳**: -
- **完成状态**: [ ]
- **关联后端接口**: POST /api/life/init-story（流式改造）, POST /api/life/choose（流式改造）
- **验收标准**: AI输出逐字展示，无白屏等待，用户感知速度显著提升
- **备注**: 需要确认 AI 服务商（MiniMax/OpenAI）是否支持流式响应，后端可采用 express 的 `res.write` 分块输出

### [待开发] 紫微斗数历史记录
- **模块**: models/ZiweiHistory.js（新建）, routes/xuanxue.js
- **功能描述**: 新建 ziwei_history 表存储紫微斗数命盘结果，补充 GET /api/xuanxue/ziwei/history、GET /api/xuanxue/ziwei/history/:id、DELETE /api/xuanxue/ziwei/history/:id 接口。参照 docs/xuanxue-prd.md 6.2节
- **优先级**: P1
- **时间戳**: -
- **完成状态**: [ ]
- **接口路径**: GET /api/xuanxue/ziwei/history, GET /api/xuanxue/ziwei/history/:id, DELETE /api/xuanxue/ziwei/history/:id
- **验收标准**: 命盘计算后可保存到历史，历史记录可查看和删除
- **备注**: ziweiCalculate 返回值需增加 historyId 字段

### [待开发] 梅花易数 API
- **模块**: services/meihuaService.js（新建）, models/MeihuaHistory.js（新建）, routes/xuanxue.js
- **功能描述**: 实现梅花易数完整算法：时间起卦（(年+月+日)%8取上卦、(年+月+日+时)%8取下卦、%6取动爻）、报数起卦、手动装卦。64卦查表、卦象变换、爻辞查询、AI解读。参照 docs/xuanxue-prd.md 3.2节
- **优先级**: P2
- **时间戳**: -
- **完成状态**: [ ]
- **接口路径**: POST /api/xuanxue/meihua/calculate, GET /api/xuanxue/meihua/history, GET /api/xuanxue/meihua/history/:id, DELETE /api/xuanxue/meihua/history/:id
- **验收标准**: 三种起卦方式均可正确生成卦象和变卦，历史记录正确存储
- **备注**: 需新建 meihua_history 表，存储完整结果 JSON

### [待开发] 六爻预测 API
- **模块**: services/liuyaoService.js（新建）, models/LiuyaoHistory.js（新建）, routes/xuanxue.js
- **功能描述**: 实现六爻预测完整算法：硬币模拟/时间起卦/手动装卦三种方式生成六爻，装六亲（以日干为基准）、装六神（日上起青龙顺排）、装世应（卦象查表）、确定变爻和变卦。参照 docs/xuanxue-prd.md 3.3节
- **优先级**: P2
- **时间戳**: -
- **完成状态**: [ ]
- **接口路径**: POST /api/xuanxue/liuyao/calculate, GET /api/xuanxue/liuyao/history, GET /api/xuanxue/liuyao/history/:id, DELETE /api/xuanxue/liuyao/history/:id
- **验收标准**: 六亲六神世应正确生成，历史记录正确存储
- **备注**: 需新建 liuyao_history 表，存储六爻结果 JSON
