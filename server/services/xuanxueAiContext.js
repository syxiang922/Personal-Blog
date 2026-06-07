const XUANXUE_CONTEXTS = [
  { key: 'bazi_structuring', name: '八字排盘分析', category: 'bazi', files: ['bazi-structuring.md'] },
  {
    key: 'bazi_interpretation',
    name: '八字命理解读',
    category: 'bazi',
    files: [
      'bazi-interpretation.md',
      'bazi-syx-method.md',
      'references/方法总纲.md',
      'references/章节导航.md',
      'references/原书摘录.md',
    ],
  },
  {
    key: 'qiangu_ziping',
    name: 'qiangu-ziping',
    category: 'bazi',
    files: ['qiangu-ziping.md'],
  },
  { key: 'meihua', name: '梅花解析', category: 'meihua', files: [] },
  { key: 'liuyao', name: '六爻解析', category: 'liuyao', files: [] },
  { key: 'ziwei', name: '紫微解析', category: 'ziwei', files: [] },
];

const LEGACY_CONTEXT_MAP = {
  bazi: 'bazi_interpretation',
};

function resolveContextKey(key = '') {
  return LEGACY_CONTEXT_MAP[key] || key;
}

function getContextMeta(key = '') {
  const resolvedKey = resolveContextKey(key);
  return XUANXUE_CONTEXTS.find(item => item.key === resolvedKey) || null;
}

module.exports = {
  XUANXUE_CONTEXTS,
  LEGACY_CONTEXT_MAP,
  resolveContextKey,
  getContextMeta,
};
