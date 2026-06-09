# 风水堪舆图片识别功能 - 技术方案

> **文档版本**: v1.0  
> **撰写日期**: 2026-06-09  
> **对应需求**: 用户反馈 #9 - 命理对话模块，追问增加图片识别（风水堪舆）  
> **状态**: 方案设计阶段

---

## 一、功能概述

### 1.1 功能定位

允许用户上传**户型图、办公室照片、门朝向照片**等图片，AI 结合玄学知识进行风水分析，给出布局建议。

**核心价值**：
- 降低风水学习门槛（用户不用懂罗盘、二十四山）
- 即时反馈（上传图片 → 1分钟内得到分析）
- 差异化竞争力（竞品大多只有文字排盘，没有图片分析）

### 1.2 使用场景

| 场景 | 用户上传 | AI 分析内容 |
|------|---------|-------------|
| **家居风水** | 户型图照片 | 财位、煞位、门朝向、厨房/卫生间位置 |
| **办公室风水** | 办公桌照片 | 座位朝向、背后靠山、桌面摆设 |
| **房屋选址** | 小区平面图为/楼栋照片 | 楼栋朝向、周边煞气（路冲、天斩煞） |

---

## 二、技术方案

### 2.1 整体架构

```
用户上传图片
  ↓
前端（Vue）→ 压缩图片 → Base64 或 FormData
  ↓
后端（Node.js）→ 调用多模态 AI API
  ↓
AI 分析（GPT-4V / Claude 3.5 Sonnet / 国产多模态模型）
  ↓
返回风水分析报告
  ↓
前端展示（支持追问）
```

### 2.2 AI 模型选择

| 模型 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **GPT-4V (OpenAI)** | 理解能力强，中文支持好 | 成本高（约 $0.01/张），国内访问慢 | ⭐⭐⭐⭐ |
| **Claude 3.5 Sonnet** | 图片理解强，支持中文 | 需要翻墙，成本高 | ⭐⭐⭐⭐ |
| **Qwen-VL (阿里)** | 国产，成本低，中文好 | 风水知识可能不够专业 | ⭐⭐⭐⭐⭐ |
| **文心一格 (百度)** | 国产，便宜 | 图片理解能力较弱 | ⭐⭐⭐ |
| **Gemini Pro Vision** | Google 出品，免费额度高 | 中文支持一般 | ⭐⭐⭐ |

**推荐方案**：**Qwen-VL（主） + GPT-4V（备用）**

- 成本低（约 ¥0.001/张）
- 中文理解好
- 阿里云国内访问快

### 2.3 后端实现

#### 2.3.1 新增接口

**接口**: `POST /api/xuanxue/fengshui/analyze`  
**Content-Type**: `multipart/form-data`

**请求参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `image` | File | 是 | 上传的图片（JPG/PNG，最大 5MB） |
| `type` | String | 是 | 图片类型：`home`（家居）、`office`（办公室）、`building`（楼栋） |
| `question` | String | 否 | 用户附加问题（如"我的财位在哪里？"） |
| `name` | String | 否 | 用户姓名（用于个性化分析） |
| `gender` | String | 否 | 性别（用于结合八字/紫微分析） |

**响应体**：

```json
{
  "code": 200,
  "data": {
    "taskId": "abc123",
    "analysis": {
      "summary": "根据您上传的户型图，整体布局方正，采光良好...",
      "caiWei": "财位在东南方（客厅对角线位置）",
      "shaWei": "卫生间门正对厨房，形成水火相冲",
      "menChaoXiang": "大门朝南，属离宅，喜用木火",
      "suggestions": [
        "建议在东南角摆放发财树或水晶洞",
        "卫生间门挂门帘，或常关卫生间门",
        "厨房可放绿色植物化解水火相冲"
      ]
    },
    "rawAiResponse": "..."  // AI 原始回复（用于调试）
  }
}
```

#### 2.3.2 后端代码实现

**文件**: `server/services/fengshuiService.js`（新建）

```javascript
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { callMultimodalAI } = require('./multimodalAiService');

async function analyzeFengshui(req, res) {
  const { type, question, name, gender } = req.body;
  const imageFile = req.files?.image;
  
  // 1. 验证图片
  if (!imageFile) {
    return res.status(400).json({ code: 400, msg: '请上传图片' });
  }
  if (imageFile.size > 5 * 1024 * 1024) {
    return res.status(400).json({ code: 400, msg: '图片不能超过 5MB' });
  }
  
  // 2. 压缩图片（可选，用 sharp 库）
  const compressedImagePath = await compressImage(imageFile.path);
  
  // 3. 调用多模态 AI
  const aiPrompt = buildFengshuiPrompt(type, question, name, gender);
  const aiResult = await callMultimodalAI({
    imagePath: compressedImagePath,
    prompt: aiPrompt,
    model: 'qwen-vl-plus',  // 或 gpt-4-vision-preview
  });
  
  // 4. 解析 AI 返回（JSON 格式）
  const analysis = parseAiResponse(aiResult);
  
  // 5. 保存记录（可选）
  await db.FengshuiHistory.create({
    user_id: req.user?.id,
    image_path: compressedImagePath,
    type,
    question,
    result: JSON.stringify(analysis),
  });
  
  // 6. 返回结果
  res.json({
    code: 200,
    data: {
      analysis,
      taskId: Date.now().toString(),
    }
  });
}

function buildFengshuiPrompt(type, question, name, gender) {
  const typeMap = {
    home: '家居风水（户型图）',
    office: '办公室风水（办公桌/办公室照片）',
    building: '楼栋风水（小区平面图/楼栋照片）',
  };
  
  return `
你是风水堪舆专家。用户上传了一张${typeMap[type]}图片，请进行分析。

## 分析要求

1. **整体评价**：图片中的布局是否方正、采光如何、有无明显煞气
2. **财位定位**：根据户型/办公室布局，指出财位在哪里
3. **煞位识别**：识别可能的煞位（如卫生间对厨房、门对门、横梁压顶等）
4. **门朝向分析**：判断大门/办公室门的朝向，对应八卦方位
5. **改善建议**：给出 3-5 条具体可操作的改善建议

## 输出格式

以 JSON 格式输出：
{
  "summary": "整体评价（100字以内）",
  "caiWei": "财位位置描述",
  "shaWei": "煞位识别（如果没有，输出'无明显煞位'）",
  "menChaoXiang": "门朝向分析",
  "suggestions": ["建议1", "建议2", "建议3"]
}

## 注意事项

- 用通俗易懂的语言，不要堆砌专业术语
- 如果没有明显问题，也要诚实说"布局合理，无明显问题"
- 建议要具体可操作（如"在东南角放发财树"而不是"增强财位"）

${question ? `## 用户附加问题\n${question}` : ''}
`;
}

function parseAiResponse(aiResult) {
  try {
    // AI 可能返回 Markdown 代码块，需要提取 JSON
    const jsonMatch = aiResult.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }
    return JSON.parse(aiResult);
  } catch (err) {
    // 解析失败，返回原始文本
    return {
      summary: aiResult,
      caiWei: '',
      shaWei: '',
      menChaoXiang: '',
      suggestions: [],
    };
  }
}

module.exports = { analyzeFengshui };
```

#### 2.3.3 多模态 AI 调用服务

**文件**: `server/services/multimodalAiService.js`（新建）

```javascript
const axios = require('axios');
require('dotenv').config();

async function callMultimodalAI({ imagePath, prompt, model = 'qwen-vl-plus' }) {
  // 1. 读取图片，转 Base64
  const imageBase64 = fs.readFileSync(imagePath).toString('base64');
  
  // 2. 根据模型选择 API
  if (model.startsWith('qwen')) {
    return await callQwenVL(imageBase64, prompt);
  } else if (model.startsWith('gpt-4')) {
    return await callGPT4V(imageBase64, prompt);
  } else {
    throw new Error(`不支持的模型: ${model}`);
  }
}

async function callQwenVL(imageBase64, prompt) {
  const response = await axios.post(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
    {
      model: 'qwen-vl-plus',
      input: {
        messages: [
          {
            role: 'user',
            content: [
              { image: `data:image/jpeg;base64,${imageBase64}` },
              { text: prompt },
            ],
          },
        ],
      },
      parameters: {
        temperature: 0.8,
        max_tokens: 1500,
      },
    },
    {
      headers: {
        'Authorization': `Bearer ${process.env.QWEN_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  
  return response.data.output.choices[0].message.content;
}

async function callGPT4V(imageBase64, prompt) {
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4-vision-preview',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            { type: 'text', text: prompt },
          ],
        },
      ],
      max_tokens: 1500,
    },
    {
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  
  return response.data.choices[0].message.content;
}

module.exports = { callMultimodalAI };
```

### 2.4 前端实现

#### 2.4.1 页面设计

**路由**: `/fengshui`（新建）  
**文件**: `web/src/views/fengshui/Index.vue`（新建）

**页面结构**：

```
┌─────────────────────────────────────────┐
│          风水堪舆                         │
│         "上传图片，AI 帮你看风水"        │
│                                          │
│  图片类型：○ 家居 ○ 办公室 ○ 楼栋      │
│                                          │
│  ┌─ 上传图片 ──────────────────────┐  │
│  │                                 │  │
│  │   点击或拖拽上传（支持 JPG/PNG） │  │
│  │   最大 5MB                      │  │
│  │                                 │  │
│  └───────────────────────────────────┘  │
│                                          │
│  附加问题（可选）：                       │
│  [___________________________________]  │
│                                          │
│  [开始分析]                              │
│                                          │
│  ── 分析结果 ──────────────────────     │
│                                          │
│  📊 整体评价                            │
│  根据您上传的户型图，整体布局方正...     │
│                                          │
│  💰 财位定位                            │
│  财位在东南方（客厅对角线位置）          │
│                                          │
│  ⚠️  煞位识别                           │
│  卫生间门正对厨房，形成水火相冲          │
│                                          │
│  🚪 门朝向分析                          │
│  大门朝南，属离宅，喜用木火            │
│                                          │
│  💡 改善建议                            │
│  1. 建议在东南角摆放发财树...           │
│  2. 卫生间门挂门帘...                  │
│                                          │
│  ── 继续追问 ──────────────────────     │
│  [你想问什么？___________________] [发送]│
│                                          │
│  💬 对话历史                            │
│  用户：我的财位在哪里？                  │
│  AI：财位在东南方...                    │
└─────────────────────────────────────────┘
```

#### 2.4.2 前端代码（核心部分）

```vue
<template>
  <div class="fengshui-container">
    <h2>风水堪舆</h2>
    <p class="subtitle">上传图片，AI 帮你看风水</p>
    
    <!-- 图片类型选择 -->
    <div class="type-selector">
      <label>
        <input type="radio" v-model="imageType" value="home" /> 家居
      </label>
      <label>
        <input type="radio" v-model="imageType" value="office" /> 办公室
      </label>
      <label>
        <input type="radio" v-model="imageType" value="building" /> 楼栋
      </label>
    </div>
    
    <!-- 上传区域 -->
    <div class="upload-area" @click="triggerUpload" @drop="handleDrop" @dragover.prevent>
      <input type="file" ref="fileInput" @change="handleFileSelect" accept="image/*" style="display: none;" />
      <p v-if="!imagePreview">点击或拖拽上传（支持 JPG/PNG，最大 5MB）</p>
      <img v-else :src="imagePreview" class="preview-image" />
    </div>
    
    <!-- 附加问题 -->
    <textarea v-model="question" placeholder="附加问题（可选），如：我的财位在哪里？"></textarea>
    
    <!-- 开始分析按钮 -->
    <button @click="startAnalysis" :disabled="!selectedFile || isAnalyzing">
      {{ isAnalyzing ? '分析中...' : '开始分析' }}
    </button>
    
    <!-- 分析结果 -->
    <div v-if="analysis" class="analysis-result">
      <h3>📊 整体评价</h3>
      <p>{{ analysis.summary }}</p>
      
      <h3>💰 财位定位</h3>
      <p>{{ analysis.caiWei }}</p>
      
      <h3>⚠️ 煞位识别</h3>
      <p>{{ analysis.shaWei }}</p>
      
      <h3>🚪 门朝向分析</h3>
      <p>{{ analysis.menChaoXiang }}</p>
      
      <h3>💡 改善建议</h3>
      <ul>
        <li v-for="(suggestion, idx) in analysis.suggestions" :key="idx">{{ suggestion }}</li>
      </ul>
    </div>
    
    <!-- 继续追问 -->
    <div v-if="analysis" class="followup-section">
      <h3>继续追问</h3>
      <input v-model="followupQuestion" placeholder="你想问什么？" />
      <button @click="sendFollowup">发送</button>
      
      <div class="chat-history">
        <div v-for="(msg, idx) in chatHistory" :key="idx" :class="msg.role">
          <strong>{{ msg.role === 'user' ? '你' : 'AI' }}：</strong>
          <p>{{ msg.content }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
      imageType: 'home',
      selectedFile: null,
      imagePreview: null,
      question: '',
      isAnalyzing: false,
      analysis: null,
      followupQuestion: '',
      chatHistory: [],
    };
  },
  methods: {
    triggerUpload() {
      this.$refs.fileInput.click();
    },
    handleFileSelect(e) {
      const file = e.target.files[0];
      this.processFile(file);
    },
    handleDrop(e) {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      this.processFile(file);
    },
    processFile(file) {
      if (!file.type.startsWith('image/')) {
        alert('请上传图片文件');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('图片不能超过 5MB');
        return;
      }
      this.selectedFile = file;
      this.imagePreview = URL.createObjectURL(file);
    },
    async startAnalysis() {
      this.isAnalyzing = true;
      
      const formData = new FormData();
      formData.append('image', this.selectedFile);
      formData.append('type', this.imageType);
      formData.append('question', this.question);
      
      try {
        const res = await axios.post('/api/xuanxue/fengshui/analyze', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        
        if (res.data.code === 200) {
          this.analysis = res.data.data.analysis;
          this.chatHistory.push({
            role: 'assistant',
            content: JSON.stringify(this.analysis),
          });
        }
      } catch (err) {
        alert('分析失败，请重试');
      } finally {
        this.isAnalyzing = false;
      }
    },
    async sendFollowup() {
      if (!this.followupQuestion.trim()) return;
      
      this.chatHistory.push({
        role: 'user',
        content: this.followupQuestion,
      });
      
      // 调用追问接口（待开发）
      // const res = await axios.post('/api/xuanxue/fengshui/followup', { ... });
      
      this.followupQuestion = '';
    },
  },
};
</script>
```

---

## 三、数据库设计

### 3.1 新增表

**表名**: `fengshui_history`

```sql
CREATE TABLE fengshui_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NULL COMMENT '用户ID（未登录为NULL）',
  image_path VARCHAR(255) NULL COMMENT '图片存储路径',
  type VARCHAR(20) NOT NULL COMMENT 'home/office/building',
  question TEXT NULL COMMENT '用户附加问题',
  result JSON NULL COMMENT 'AI 分析结果',
  chat_history JSON NULL COMMENT '追问对话历史',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL COMMENT '软删除时间',
  
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);
```

---

## 四、开发排期

| 任务编号 | 任务内容 | 预估工时 | 依赖 |
|---------|---------|---------|------|
| T001 | 申请阿里云通义千问 API Key | 0.5h | 无 |
| T002 | 后端：创建 `multimodalAiService.js` | 2h | T001 |
| T003 | 后端：创建 `fengshuiService.js` | 2h | T002 |
| T004 | 后端：添加路由 `POST /api/xuanxue/fengshui/analyze` | 0.5h | T003 |
| T005 | 数据库：创建 `fengshui_history` 表 | 0.5h | 无 |
| T006 | 前端：创建 `views/fengshui/Index.vue` | 4h | 无 |
| T007 | 前端：实现图片上传 + 预览 | 2h | T006 |
| T008 | 前端：展示分析结果 | 2h | T006 |
| T009 | 前端：实现追问功能 | 2h | T008 |
| T010 | 联调测试 | 2h | T004, T009 |
| T011 | 部署上线 | 0.5h | T010 |

**总预估工时**：18.5h

---

## 五、风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| **AI 理解错误** | 给出错误风水建议 | 1. 优化 prompt，明确输出格式<br>2. 增加人工审核机制（后台可查看所有分析结果） |
| **图片隐私泄露** | 用户上传户型图涉及隐私 | 1. 图片加密存储<br>2. 定期清理（7天后删除）<br>3. 用户可手动删除 |
| **AI API 成本高** | 每次分析约 ¥0.01 | 1. 限制免费用户每日 3 次<br>2. 会员无限制<br>3. 缓存相同图片的分析结果 |
| **图片质量差** | AI 无法识别 | 1. 前端压缩图片<br>2. 提示用户"请确保图片清晰，光线充足" |

---

## 六、验收标准

### 6.1 功能验收

- [ ] 用户能上传图片（JPG/PNG，最大 5MB）
- [ ] 选择图片类型（家居/办公室/楼栋）
- [ ] AI 在 1 分钟内返回分析结果
- [ ] 分析结果包含：整体评价、财位、煞位、门朝向、改善建议
- [ ] 用户能继续追问（如"我的财位在哪里？"）
- [ ] 未登录用户能使用（历史记录绑定设备）

### 6.2 性能验收

- [ ] 图片上传时间 < 3s（5MB 图片）
- [ ] AI 分析时间 < 60s
- [ ] 页面加载时间 < 2s

### 6.3 兼容性验收

- [ ] Chrome、Firefox、Safari、Edge 最新版本正常运行
- [ ] 移动端正常上传图片（调用相机/相册）

---

## 七、后续迭代方向

| 版本 | 功能 |
|------|------|
| v1.1 | 支持多张图片上传（如户型图 + 实地照片） |
| v1.2 | 结合用户八字/紫微命盘，个性化风水建议 |
| v1.3 | 3D 户型图分析（用户画户型图，AI 分析） |
| v2.0 | AR 实时看风水（手机摄像头实时分析） |

---

**文档结束**

> **变更日志**：
> - 2026-06-09：初版发布（v1.0）
