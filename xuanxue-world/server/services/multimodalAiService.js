const db = require('../models');
const { loadContextSkill, resolveInternalContextConfig } = require('./internalAiService');
const { getContextMeta, resolveContextKey, STYLE_PROMPTS } = require('./xuanxueAiContext');
const { log } = require('./logService');

const fetchApi = globalThis.fetch || require('node-fetch');

/**
 * 多模态 AI 调用 — 发送图片 + 文本给视觉模型
 * @param {Object} options
 * @param {string} options.contextType - 上下文类型 key
 * @param {string} options.imageUrl - 图片 URL（base64 data URL 或 http URL）
 * @param {string} options.prompt - 用户文本提示
 * @param {Array}  options.history - 对话历史 [{role, content}]
 * @param {string} options.style - 风格 (plain/traditional)
 * @returns {Promise<Object>} { content, usage }
 */
async function callMultimodalChat({ contextType, imageUrl, prompt, history = [], style = 'plain' }) {
  // 解析上下文配置
  const contextMeta = getContextMeta(contextType);
  if (!contextMeta) throw new Error(`未知上下文类型: ${contextType}`);

  const internalConfig = await resolveInternalContextConfig(contextType);
  const { apiKey, baseUrl, model } = internalConfig;
  if (!apiKey || !model) throw new Error('风水分析服务未配置 AI 模型，请先在后台设置');

  // 加载 Skill 内容
  const skillContent = loadContextSkill(contextMeta.category, contextMeta.files);

  // 组装系统消息
  let systemContent = skillContent || `你是风水堪舆分析专家。`;
  const styleKey = style || 'plain';
  const stylePrompt = STYLE_PROMPTS[styleKey];
  if (stylePrompt) {
    systemContent = `${systemContent}\n\n${stylePrompt}`;
  }

  // 组装消息列表
  const messages = [{ role: 'system', content: systemContent }];

  // 添加历史消息（只取文本）
  for (const msg of history.slice(-20)) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({ role: msg.role, content: msg.content });
    }
  }

  // 构造当前用户消息（含图片）
  const userContent = [];
  if (imageUrl) {
    userContent.push({
      type: 'image_url',
      image_url: { url: imageUrl },
    });
  }
  if (prompt) {
    userContent.push({ type: 'text', text: prompt });
  }
  if (userContent.length === 1 && userContent[0].type === 'text') {
    messages.push({ role: 'user', content: prompt });
  } else if (userContent.length > 0) {
    messages.push({ role: 'user', content: userContent });
  }

  const url = `${baseUrl}/chat/completions`;
  const body = {
    model,
    messages,
    max_tokens: 4096,
    temperature: 0.7,
  };

  const response = await fetchApi(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 请求失败: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';
  const usage = data.usage || {};

  return { content, usage };
}

module.exports = { callMultimodalChat };
