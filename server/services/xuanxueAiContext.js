const STYLE_PROMPTS = {
  plain: `输出风格：大白话版。要求：
1. 禁用命理术语，用日常比喻代替（如"七杀"→"你性格强势，像一把双刃剑"）
2. 不说客套话，直接讲重点
3. 每个结论要给具体的生活场景举例
4. 结尾给1-2条可操作的建议`,
  // traditional 不设提示，保持原始 Skill 输出
};

const XUANXUE_CONTEXTS = [
  {
    key: 'bazi_structuring',
    name: '八字排盘分析',
    category: 'bazi',
    files: ['references/bazi-structuring.md'],
  },
  {
    key: 'bazi_interpretation',
    name: '八字命理解读',
    category: 'bazi',
    files: [
      'qiangu-ziping.md',
      'references/bazi-interpretation.md',
      'references/bazi-syx-method.md',
      'references/方法总纲.md',
      'references/章节导航.md',
      'references/原书摘录.md',
    ],
  },
  {
    key: 'qiangu_ziping',
    name: '新派子平',
    category: 'bazi',
    files: [
      'qiangu-ziping.md',
      'references/bazi-interpretation.md',
      'references/bazi-syx-method.md',
      'references/方法总纲.md',
      'references/章节导航.md',
      'references/原书摘录.md',
    ],
  },
  { key: 'meihua', name: '梅花解析', category: 'meihua', files: [] },
  { key: 'liuyao', name: '六爻解析', category: 'liuyao', files: [] },
  { key: 'ziwei', name: '紫微解析', category: 'ziwei', files: [] },
  {
    key: 'fengshui_analysis',
    name: '风水堪舆',
    category: 'fengshui',
    files: ['fengshui-analysis.md'],
  },
  {
    key: 'bazi_shichen_inference',
    name: '时辰反推',
    category: 'bazi',
    files: ['shichen-inference.md'],
  },
];

const LEGACY_CONTEXT_MAP = {
  bazi: 'qiangu_ziping',
};

function resolveContextKey(key = '') {
  return LEGACY_CONTEXT_MAP[key] || key;
}

function getContextMeta(key = '') {
  const resolvedKey = resolveContextKey(key);
  return XUANXUE_CONTEXTS.find(item => item.key === resolvedKey) || null;
}

function getContextFallbackKeys(key = '') {
  const resolvedKey = resolveContextKey(key);
  const meta = XUANXUE_CONTEXTS.find(item => item.key === resolvedKey);
  if (!meta) return [];
  return XUANXUE_CONTEXTS
    .filter(item => item.category === meta.category && item.key !== resolvedKey)
    .map(item => item.key);
}

module.exports = {
  XUANXUE_CONTEXTS,
  STYLE_PROMPTS,
  LEGACY_CONTEXT_MAP,
  resolveContextKey,
  getContextMeta,
  getContextFallbackKeys,
};
