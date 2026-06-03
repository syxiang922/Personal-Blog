const fetch = globalThis.fetch || require('node-fetch');
const db = require('../models');

async function getConfig() {
  if (db.AiModel) {
    const defaultModel = await db.AiModel.findOne({ where: { is_default: 1, is_active: 1 } });
    if (defaultModel) {
      return {
        endpoint: defaultModel.endpoint,
        apiKey: db.AiModel.decryptKey(defaultModel.api_key_encrypted),
        model: defaultModel.model,
        temperature: defaultModel.temperature,
        maxTokens: db.AiModel.normalizeMaxTokens(defaultModel.max_tokens),
        enableThinking: !!defaultModel.enable_thinking,
        systemPrompt: defaultModel.system_prompt || '',
      };
    }

    const anyModel = await db.AiModel.findOne({ where: { is_active: 1 }, order: [['sort_order', 'ASC']] });
    if (anyModel) {
      return {
        endpoint: anyModel.endpoint,
        apiKey: db.AiModel.decryptKey(anyModel.api_key_encrypted),
        model: anyModel.model,
        temperature: anyModel.temperature,
        maxTokens: db.AiModel.normalizeMaxTokens(anyModel.max_tokens),
        enableThinking: !!anyModel.enable_thinking,
        systemPrompt: anyModel.system_prompt || '',
      };
    }
  }

  const config = await db.SiteConfig.findOne({ where: { key: 'ai_config' } });
  if (!config || !config.value) return null;
  try {
    return JSON.parse(config.value);
  } catch {
    return null;
  }
}

function isAnthropicAPI(endpoint = '') {
  return endpoint.includes('/anthropic');
}

function ensureConfigReady(config, message) {
  if (!config || !config.apiKey || !config.endpoint || !config.model) {
    throw new Error(message);
  }
  db.AiModel.assertHeaderSafe(config.apiKey, 'API Key');
}

function parseStructuredContent(content) {
  if (!content) throw new Error('AI response content is empty');

  let cleanContent = content;
  try {
    return JSON.parse(cleanContent);
  } catch {
    const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) cleanContent = jsonMatch[0];
    cleanContent = cleanContent
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/,(\s*[}\]])/g, '$1');
    try {
      return JSON.parse(cleanContent);
    } catch {
      let fixed = cleanContent;
      const openBraces = (fixed.match(/\{/g) || []).length;
      const closeBraces = (fixed.match(/\}/g) || []).length;
      const openBrackets = (fixed.match(/\[/g) || []).length;
      const closeBrackets = (fixed.match(/\]/g) || []).length;
      for (let i = 0; i < openBrackets - closeBrackets; i++) fixed += ']';
      for (let i = 0; i < openBraces - closeBraces; i++) fixed += '}';
      fixed = fixed.replace(/"(\w+)"\s*:\s*"[^"]*$/g, (m) => `${m}"`);
      fixed = fixed.replace(/"(\w+)"\s*:\s*[^}\]"]*$/g, (m) => `${m}}`);
      try {
        return JSON.parse(fixed);
      } catch {
        throw new Error('AI response format could not be parsed');
      }
    }
  }
}

async function callAI(systemPrompt, userPrompt) {
  const config = await getConfig();
  ensureConfigReady(config, 'AI is not configured. Please configure an active model first.');

  const anthropic = isAnthropicAPI(config.endpoint);
  let resp;

  if (anthropic) {
    const body = {
      model: config.model,
      max_tokens: config.maxTokens || 2000,
      system: systemPrompt,
      messages: [
        { role: 'user', content: [{ type: 'text', text: userPrompt }] },
      ],
    };

    const apiURL = config.endpoint.endsWith('/v1/messages')
      ? config.endpoint
      : config.endpoint.replace(/\/$/, '') + '/v1/messages';

    resp = await fetch(apiURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
  } else {
    const body = {
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: config.temperature || 0.9,
      max_tokens: config.maxTokens || 2000,
    };
    if (config.enableThinking) body.enable_thinking = true;

    resp = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
  }

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    let hint = '';
    if (resp.status === 404) hint = ' (please verify the API endpoint path)';
    else if (resp.status === 401) hint = ' (API Key appears invalid)';
    else if (resp.status === 429) hint = ' (request rate limit exceeded)';
    throw new Error(`AI API returned ${resp.status}${hint}: ${text.substring(0, 200)}`);
  }

  const data = await resp.json();
  let content;

  if (anthropic) {
    const textBlock = (data.content || []).find((block) => block.type === 'text');
    content = textBlock?.text;
  } else {
    content = data.choices?.[0]?.message?.content;
  }

  return parseStructuredContent(content);
}

async function callAIStream(systemPrompt, userPrompt, onChunk) {
  const config = await getConfig();
  ensureConfigReady(config, 'AI is not configured.');

  const anthropic = isAnthropicAPI(config.endpoint);

  if (anthropic) {
    const result = await callAI(systemPrompt, userPrompt);
    if (onChunk) onChunk(JSON.stringify(result));
    return result;
  }

  const body = {
    model: config.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: config.temperature || 0.9,
    max_tokens: config.maxTokens || 2000,
    stream: true,
  };
  if (config.enableThinking) body.enable_thinking = true;

  const resp = await fetch(config.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`AI API returned ${resp.status}: ${text.substring(0, 200)}`);
  }

  let fullContent = '';
  const decoder = new TextDecoder();

  if (resp.body && typeof resp.body[Symbol.asyncIterator] === 'function') {
    for await (const chunk of resp.body) {
      const text = decoder.decode(chunk, { stream: true });
      const lines = text.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            fullContent += delta;
            if (onChunk) onChunk(delta);
          }
        } catch {}
      }
    }
  } else {
    const text = await resp.text();
    const data = JSON.parse(text);
    fullContent = data.choices?.[0]?.message?.content || '';
  }

  return parseStructuredContent(fullContent);
}

module.exports = { callAI, callAIStream, getConfig };
