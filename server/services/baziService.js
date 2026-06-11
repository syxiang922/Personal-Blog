const db = require('../models');
const { log } = require('../services/logService');
const { assertQuota, recordUsage } = require('./xuanxueQuotaService');
const { callInternalContextChat } = require('./internalAiService');

function parseAiSession(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function normalizeAiSession(session) {
  if (!session || typeof session !== 'object') return null;
  return {
    sourcePrompt: typeof session.sourcePrompt === 'string' ? session.sourcePrompt : '',
    pillars: session.pillars && typeof session.pillars === 'object' ? session.pillars : {},
    shishen: session.shishen && typeof session.shishen === 'object' ? session.shishen : {},
    canggan: session.canggan && typeof session.canggan === 'object' ? session.canggan : {},
    shensha: session.shensha && typeof session.shensha === 'object' ? session.shensha : {},
    kongwang: session.kongwang && typeof session.kongwang === 'object' ? session.kongwang : {},
    nayin: session.nayin && typeof session.nayin === 'object' ? session.nayin : {},
    wuxingProfile: session.wuxingProfile && typeof session.wuxingProfile === 'object' ? session.wuxingProfile : {},
    dayMaster: typeof session.dayMaster === 'string' ? session.dayMaster : '',
    patternType: typeof session.patternType === 'string' ? session.patternType : '',
    strongWeakType: typeof session.strongWeakType === 'string' ? session.strongWeakType : '',
    pattern: typeof session.pattern === 'string' ? session.pattern : '',
    usefulGod: typeof session.usefulGod === 'string' ? session.usefulGod : '',
    avoidGod: typeof session.avoidGod === 'string' ? session.avoidGod : '',
    xiaoyun: session.xiaoyun && typeof session.xiaoyun === 'object' ? session.xiaoyun : null,
    dayun: Array.isArray(session.dayun) ? session.dayun : [],
    liuNian: Array.isArray(session.liuNian) ? session.liuNian : [],
    wuxingSummary: Array.isArray(session.wuxingSummary) ? session.wuxingSummary.slice(0, 20) : [],
    chartData: session.chartData && typeof session.chartData === 'object' ? session.chartData : {},
    displayMessages: Array.isArray(session.displayMessages)
      ? session.displayMessages
        .filter(item => item && typeof item === 'object' && (item.role === 'user' || item.role === 'assistant'))
        .map(item => ({
          role: item.role,
          content: typeof item.content === 'string' ? item.content : '',
        }))
        .slice(0, 100)
      : [],
  };
}

function parseAiJson(text = '') {
  let s = String(text || '').trim();
  // 去掉 markdown 代码块
  s = s.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
  s = s.trim();

  // 找最外层 { 到匹配的 }
  let start = s.indexOf('{');
  if (start < 0) throw new Error('未找到 JSON 对象');

  let depth = 0;
  let end = -1;
  for (let i = start; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') depth--;
    if (depth === 0) { end = i; break; }
  }
  if (end < 0) throw new Error('JSON 括号不匹配');

  const jsonText = s.substring(start, end + 1);
  try {
    return JSON.parse(jsonText);
  } catch (e) {
    console.error('parseAiJson 失败，原始内容:\n', s.substring(0, 800));
    throw e;
  }
}

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const GAN_WUXING = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };
const ZHI_WUXING = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };

const ZHI_CANGGAN = {
  '子': ['癸'], '丑': ['己', '癸', '辛'], '寅': ['甲', '丙', '戊'], '卯': ['乙'],
  '辰': ['戊', '乙', '癸'], '巳': ['丙', '庚', '戊'], '午': ['丁', '己'], '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'], '酉': ['辛'], '戌': ['戊', '辛', '丁'], '亥': ['壬', '甲'],
};

const NAYIN_TABLE = [
  '海中金','海中金','炉中火','炉中火','大林木','大林木','路旁土','路旁土','剑锋金','剑锋金',
  '山头火','山头火','涧下水','涧下水','城头土','城头土','白蜡金','白蜡金','杨柳木','杨柳木',
  '泉中水','泉中水','屋上土','屋上土','霹雳火','霹雳火','松柏木','松柏木','长流水','长流水',
  '砂石金','砂石金','山下火','山下火','平地木','平地木','壁上土','壁上土','金箔金','金箔金',
  '覆灯火','覆灯火','天河水','天河水','大驿土','大驿土','钗钏金','钗钏金','桑柘木','桑柘木',
  '大溪水','大溪水','沙中土','沙中土','天上火','天上火','石榴木','石榴木','大海水','大海水',
];

function getNayin(gan, zhi) {
  const ganIdx = TIAN_GAN.indexOf(gan);
  const zhiIdx = DI_ZHI.indexOf(zhi);
  if (ganIdx < 0 || zhiIdx < 0) return '';
  return NAYIN_TABLE[ganIdx * 6 + Math.floor(zhiIdx / 2)] || '';
}

function getNayinElement(nayin = '') {
  if (!nayin) return '';
  if (nayin.includes('金')) return '金';
  if (nayin.includes('木')) return '木';
  if (nayin.includes('水')) return '水';
  if (nayin.includes('火')) return '火';
  if (nayin.includes('土')) return '土';
  return '';
}

const JIE_BASE = {
  0:  { base: 6.11,  month: 1 },   // 小寒
  2:  { base: 4.81,  month: 2 },   // 立春
  4:  { base: 5.63,  month: 3 },   // 惊蛰
  6:  { base: 5.59,  month: 4 },   // 清明
  8:  { base: 5.52,  month: 5 },   // 立夏
  10: { base: 6.04,  month: 6 },   // 芒种
  12: { base: 7.25,  month: 7 },   // 小暑
  14: { base: 7.85,  month: 8 },   // 立秋
  16: { base: 8.96,  month: 9 },   // 白露
  18: { base: 9.14,  month: 10 },  // 寒露
  20: { base: 7.86,  month: 11 },  // 立冬
  22: { base: 7.18,  month: 12 },  // 大雪
};

const MONTH_ZHI_TO_JIE = [22, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];

function getJieDate(year, jieIndex) {
  const info = JIE_BASE[jieIndex];
  if (!info) return null;
  const D = info.base + 0.2422 * (year - 1900) - Math.floor((year - 1900) / 4);
  return new Date(year, info.month - 1, Math.floor(D));
}

function calcStartAge(yearGanIndex, baziMonthZhiIndex, gender, solarYear, solarMonth, solarDay) {
  const isYangYear = yearGanIndex % 2 === 0;
  const isMale = gender === '男';
  const forward = (isYangYear && isMale) || (!isYangYear && !isMale);

  const thisJieIdx = MONTH_ZHI_TO_JIE[baziMonthZhiIndex];
  const nextJieIdx = MONTH_ZHI_TO_JIE[(baziMonthZhiIndex + 1) % 12];

  const birthDate = new Date(solarYear, solarMonth - 1, solarDay);

  let targetJieIdx, targetYear;
  if (forward) {
    targetJieIdx = nextJieIdx;
    targetYear = solarYear;
    if (nextJieIdx < thisJieIdx) targetYear += 1;
  } else {
    targetJieIdx = thisJieIdx;
    targetYear = solarYear;
    if (thisJieIdx > nextJieIdx) targetYear -= 1;
  }

  const targetDate = getJieDate(targetYear, targetJieIdx);
  if (!targetDate) return 1;

  let daysDiff;
  if (forward) {
    daysDiff = (targetDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24);
  } else {
    daysDiff = (birthDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24);
  }
  if (daysDiff < 0) daysDiff = 0;

  const zhouSui = Math.ceil(daysDiff / 3);
  return Math.max(zhouSui + 1, 1);
}

function calcDaYun(yearGanIndex, baziMonthGanIndex, baziMonthZhiIndex, gender, solarYear, solarMonth, solarDay, shenshaRefs = {}) {
  const isYangYear = yearGanIndex % 2 === 0;
  const isMale = gender === '男';
  const forward = (isYangYear && isMale) || (!isYangYear && !isMale);

  const startAge = calcStartAge(yearGanIndex, baziMonthZhiIndex, gender, solarYear, solarMonth, solarDay);

  const dayunList = [];
  for (let i = 0; i < 8; i++) {
    const step = forward ? (i + 1) : -(i + 1);
    const ganIdx = ((baziMonthGanIndex + step) % 10 + 10) % 10;
    const zhiIdx = ((baziMonthZhiIndex + step) % 12 + 12) % 12;
    const age = startAge + i * 10;
    if (age > 120) break;
    const gan = TIAN_GAN[ganIdx];
    const zhi = DI_ZHI[zhiIdx];
    const ganZhi = gan + zhi;
    dayunList.push({
      gan, zhi, ganZhi,
      startAge: age,
      endAge: age + 9,
      startYear: solarYear + age - 1,
      endYear: solarYear + age - 1 + 9,
      shensha: getShenSha(gan, zhi, { ...shenshaRefs, pillarKey: '' }),
    });
  }
  return dayunList;
}

const SHISHEN_NAME = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'];

function getShiShen(dayGan, targetGan) {
  const dayIdx = TIAN_GAN.indexOf(dayGan);
  const targetIdx = TIAN_GAN.indexOf(targetGan);
  if (dayIdx < 0 || targetIdx < 0) return '';
  const dayWx = Math.floor(dayIdx / 2);
  const targetWx = Math.floor(targetIdx / 2);
  const isSame = dayIdx % 2 === targetIdx % 2;
  const diff = (targetWx - dayWx + 5) % 5;
  const base = diff * 2;
  return isSame ? SHISHEN_NAME[base] : SHISHEN_NAME[base + 1];
}

function getZhiShiShen(dayGan, zhi) {
  const cangGanList = ZHI_CANGGAN[zhi] || [];
  const primaryGan = cangGanList[0];
  return primaryGan ? getShiShen(dayGan, primaryGan) : '';
}

function buildShiShenFromBazi(bazi) {
  const dayGan = bazi?.day?.gan;
  const result = {};
  ['year', 'month', 'day', 'hour'].forEach(pos => {
    const pillar = bazi?.[pos] || {};
    result[pos] = {
      gan: getShiShen(dayGan, pillar.gan),
      zhi: getZhiShiShen(dayGan, pillar.zhi),
      cangGan: (ZHI_CANGGAN[pillar.zhi] || []).map(cg => ({ gan: cg, shiShen: getShiShen(dayGan, cg) })),
    };
  });
  return result;
}

const PATTERN_LABEL_MAP = {
  正官: '正官格',
  七杀: '七杀格',
  正财: '正财格',
  偏财: '偏财格',
  正印: '正印格',
  偏印: '偏印格',
  食神: '食神格',
  伤官: '伤官格',
  比肩: '建禄格',
  劫财: '月劫格',
};

const EIGHT_PATTERN_GODS = new Set(['正官', '七杀', '正财', '偏财', '正印', '偏印', '食神', '伤官']);

function derivePatternType(bazi) {
  const dayGan = bazi?.day?.gan;
  const monthZhi = bazi?.month?.zhi;
  if (!dayGan || !monthZhi) return '';

  const monthHiddenGans = ZHI_CANGGAN[monthZhi] || [];
  if (!monthHiddenGans.length) return '';

  const hiddenGods = monthHiddenGans.map(gan => getShiShen(dayGan, gan)).filter(Boolean);
  const visibleGods = ['year', 'month', 'hour']
    .map(pos => getShiShen(dayGan, bazi?.[pos]?.gan))
    .filter(Boolean);

  const primaryGod = hiddenGods[0] || '';

  if (EIGHT_PATTERN_GODS.has(primaryGod)) {
    return PATTERN_LABEL_MAP[primaryGod] || '';
  }

  const matchedVisibleGod = hiddenGods.find(god => EIGHT_PATTERN_GODS.has(god) && visibleGods.includes(god));
  if (matchedVisibleGod) {
    return PATTERN_LABEL_MAP[matchedVisibleGod] || '';
  }

  if (primaryGod === '比肩' || primaryGod === '劫财') {
    return PATTERN_LABEL_MAP[primaryGod] || '';
  }

  return '';
}

function buildStructuredSourceData(sourceData = {}) {
  const bazi = sourceData.bazi || {};
  const shiShen = sourceData.shiShen || buildShiShenFromBazi(bazi);
  const wuxing = sourceData.wuxing || {};
  return {
    name: sourceData.name || '',
    gender: sourceData.gender || '',
    solar: sourceData.solar || null,
    lunar: sourceData.lunar || null,
    trueSolarTime: sourceData.trueSolarTime || null,
    bazi: {
      year: { gan: bazi.year?.gan || '', zhi: bazi.year?.zhi || '', nayin: bazi.year?.nayin || '' },
      month: { gan: bazi.month?.gan || '', zhi: bazi.month?.zhi || '', nayin: bazi.month?.nayin || '' },
      day: { gan: bazi.day?.gan || '', zhi: bazi.day?.zhi || '', nayin: bazi.day?.nayin || '' },
      hour: { gan: bazi.hour?.gan || '', zhi: bazi.hour?.zhi || '', nayin: bazi.hour?.nayin || '' },
    },
    shiShen,
    shensha: {
      year: Array.isArray(bazi.year?.shensha) ? bazi.year.shensha : [],
      month: Array.isArray(bazi.month?.shensha) ? bazi.month.shensha : [],
      day: Array.isArray(bazi.day?.shensha) ? bazi.day.shensha : [],
      hour: Array.isArray(bazi.hour?.shensha) ? bazi.hour.shensha : [],
    },
    wuxing: {
      count: wuxing.count || {},
      percent: wuxing.percent || {},
      dayWx: wuxing.dayWx || '',
      strongest: wuxing.strongest || '',
      weakest: wuxing.weakest || '',
      pattern: wuxing.pattern || '',
      yongShen: wuxing.yongShen || '',
      xiShen: wuxing.xiShen || '',
      jiShen: wuxing.jiShen || '',
    },
  };
}

function buildFallbackStructuredResult(sourceData = {}) {
  const compact = buildStructuredSourceData(sourceData);
  const bazi = compact.bazi || {};
  const shiShen = compact.shiShen || {};
  const wuxing = compact.wuxing || {};
  const patternType = derivePatternType(sourceData.bazi || {});
  const pillars = {
    year: `${bazi.year?.gan || ''}${bazi.year?.zhi || ''}`,
    month: `${bazi.month?.gan || ''}${bazi.month?.zhi || ''}`,
    day: `${bazi.day?.gan || ''}${bazi.day?.zhi || ''}`,
    hour: `${bazi.hour?.gan || ''}${bazi.hour?.zhi || ''}`,
  };
  const canggan = {};
  ['year', 'month', 'day', 'hour'].forEach(pos => {
    canggan[pos] = Array.isArray(shiShen?.[pos]?.cangGan)
      ? shiShen[pos].cangGan.map(item => ({
        gan: item?.gan || '',
        shishen: item?.shiShen || item?.shishen || '',
      }))
      : [];
  });

  const summary = [];
  if (wuxing.pattern) summary.push(`日主${wuxing.pattern}`)
  if (wuxing.strongest && wuxing.percent?.[wuxing.strongest] != null) {
    summary.push(`${wuxing.strongest}最旺，占${wuxing.percent[wuxing.strongest]}%`)
  }
  if (wuxing.weakest && wuxing.percent?.[wuxing.weakest] != null) {
    summary.push(`${wuxing.weakest}偏弱，占${wuxing.percent[wuxing.weakest]}%`)
  }
  if (wuxing.yongShen) summary.push(`用神取${wuxing.yongShen}`)

  return {
    pillars,
    shishen: {
      year: { gan: shiShen.year?.gan || '', zhi: shiShen.year?.zhi || '' },
      month: { gan: shiShen.month?.gan || '', zhi: shiShen.month?.zhi || '' },
      day: { gan: shiShen.day?.gan || '', zhi: shiShen.day?.zhi || '' },
      hour: { gan: shiShen.hour?.gan || '', zhi: shiShen.hour?.zhi || '' },
    },
    canggan,
    shensha: {
      year: Array.isArray(sourceData?.bazi?.year?.shensha) ? sourceData.bazi.year.shensha : [],
      month: Array.isArray(sourceData?.bazi?.month?.shensha) ? sourceData.bazi.month.shensha : [],
      day: Array.isArray(sourceData?.bazi?.day?.shensha) ? sourceData.bazi.day.shensha : [],
      hour: Array.isArray(sourceData?.bazi?.hour?.shensha) ? sourceData.bazi.hour.shensha : [],
    },
    nayin: {
      year: bazi.year?.nayin || '',
      month: bazi.month?.nayin || '',
      day: bazi.day?.nayin || '',
      hour: bazi.hour?.nayin || '',
    },
    dayMaster: bazi.day?.gan || '',
    patternType,
    strongWeakType: wuxing.pattern || '',
    pattern: wuxing.pattern || '',
    usefulGod: wuxing.yongShen || '',
    avoidGod: wuxing.jiShen || '',
    wuxingSummary: summary.slice(0, 4),
  };
}

function calcLiuNian(dayGan, startYear, count, shenshaRefs = {}) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const y = startYear + i;
    const ganIdx = (y - 4) % 10;
    const zhiIdx = (y - 4) % 12;
    const gan = TIAN_GAN[ganIdx < 0 ? ganIdx + 10 : ganIdx];
    const zhi = DI_ZHI[zhiIdx < 0 ? zhiIdx + 12 : zhiIdx];
    list.push({
      year: y, gan, zhi, ganZhi: gan + zhi,
      shensha: getShenSha(gan, zhi, { ...shenshaRefs, pillarKey: '' }),
    });
  }
  return list;
}

function calcXiaoYun(hourGanIndex, hourZhiIndex, gender, yearGanIndex, solarYear, referenceYear = new Date().getFullYear()) {
  const isYangYear = yearGanIndex % 2 === 0;
  const isMale = gender === '男';
  const forward = (isYangYear && isMale) || (!isYangYear && !isMale);
  const age = Math.max(referenceYear - solarYear + 1, 1);
  const step = forward ? age : -age;
  const ganIndex = ((hourGanIndex + step) % 10 + 10) % 10;
  const zhiIndex = ((hourZhiIndex + step) % 12 + 12) % 12;
  return {
    age,
    year: referenceYear,
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    ganZhi: `${TIAN_GAN[ganIndex]}${DI_ZHI[zhiIndex]}`,
    direction: forward ? '顺行' : '逆行',
  };
}

function analyzeWuXing(bazi) {
  const count = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
  const GAN_WEIGHT = 1;
  const ZHI_WEIGHT = 1;
  const MONTH_BRANCH_WEIGHT = 2.2;
  const CANGGAN_WEIGHT = 0.3;
  const MONTH_CANGGAN_WEIGHT = 0.45;
  const SUPPORT_GAN_WEIGHT = 1;
  const SUPPORT_ZHI_WEIGHT = 0.9;
  const SUPPORT_MONTH_ZHI_WEIGHT = 1.8;
  const SUPPORT_CANGGAN_WEIGHT = 0.25;
  const SUPPORT_MONTH_CANGGAN_WEIGHT = 0.35;

  ['year', 'month', 'day', 'hour'].forEach(pos => {
    const gWx = GAN_WUXING[bazi[pos].gan];
    const zWx = ZHI_WUXING[bazi[pos].zhi];
    const branchWeight = pos === 'month' ? MONTH_BRANCH_WEIGHT : ZHI_WEIGHT;
    const hiddenStemWeight = pos === 'month' ? MONTH_CANGGAN_WEIGHT : CANGGAN_WEIGHT;
    count[gWx] += GAN_WEIGHT;
    count[zWx] += branchWeight;
    (ZHI_CANGGAN[bazi[pos].zhi] || []).forEach(cg => {
      count[GAN_WUXING[cg]] += hiddenStemWeight;
    });
  });

  const total = Object.values(count).reduce((a, b) => a + b, 0);
  const dayWx = GAN_WUXING[bazi.day.gan];
  const sorted = Object.entries(count).sort((a, b) => b[1] - a[1]);

  let strongest = sorted[0][0];
  let weakest = sorted[sorted.length - 1][0];

  const shengWo = { '木': '水', '火': '木', '土': '火', '金': '土', '水': '金' };
  const woSheng = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  const keWo = { '木': '金', '火': '水', '土': '木', '金': '火', '水': '土' };
  const woKe = { '木': '土', '火': '金', '土': '水', '金': '木', '水': '火' };
  const supportElements = new Set([dayWx, shengWo[dayWx]]);
  const drainElements = new Set([woSheng[dayWx], woKe[dayWx], keWo[dayWx]]);
  let supportScore = 0;
  let drainScore = 0;

  function addScore(element, weight) {
    if (!element || !weight) return;
    if (supportElements.has(element)) supportScore += weight;
    if (drainElements.has(element)) drainScore += weight;
  }

  ['year', 'month', 'day', 'hour'].forEach(pos => {
    const pillar = bazi[pos];
    const branch = pillar.zhi;
    const ganElement = GAN_WUXING[pillar.gan];
    const branchElement = ZHI_WUXING[branch];
    const zhiWeight = pos === 'month' ? SUPPORT_MONTH_ZHI_WEIGHT : SUPPORT_ZHI_WEIGHT;
    const hiddenWeight = pos === 'month' ? SUPPORT_MONTH_CANGGAN_WEIGHT : SUPPORT_CANGGAN_WEIGHT;

    addScore(ganElement, SUPPORT_GAN_WEIGHT);

    // 新派修正：辰丑为湿土，对戊己土不作帮根论，不能按普通土根助身。
    const wetEarthBlocksRoot = dayWx === '土' && (branch === '辰' || branch === '丑');
    if (!wetEarthBlocksRoot || branchElement !== '土') {
      addScore(branchElement, zhiWeight);
    }

    (ZHI_CANGGAN[branch] || []).forEach(cg => {
      const hiddenElement = GAN_WUXING[cg];
      if (wetEarthBlocksRoot && hiddenElement === '土') return;
      addScore(hiddenElement, hiddenWeight);
    });
  });

  // 月令主气额外加权：当令五行的生扶/克耗对日主影响最大。
  const monthElement = ZHI_WUXING[bazi.month.zhi];
  addScore(monthElement, 1.2);

  const pattern = supportScore >= drainScore ? '身强' : '身弱';
  const strongestDrain = [...drainElements].sort((a, b) => count[b] - count[a])[0];
  const strongestSupport = [...supportElements].sort((a, b) => count[b] - count[a])[0];
  const yongShen = pattern === '身强'
    ? strongestDrain
    : `${shengWo[dayWx]}${dayWx}`;
  const xiShen = pattern === '身强'
    ? strongestDrain
    : shengWo[dayWx];
  const jiShen = pattern === '身强'
    ? `${shengWo[dayWx]}${dayWx}`
    : `${woKe[dayWx]}${keWo[dayWx]}`;

  return {
    count: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    percent: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v / total * 100)])),
    dayWx,
    strongest,
    weakest,
    pattern,
    yongShen,
    xiShen,
    jiShen,
    supportScore: Math.round(supportScore * 100) / 100,
    drainScore: Math.round(drainScore * 100) / 100,
    strongestSupport,
    strongestDrain,
  };
}

function genInterpretation(bazi, wuxing, gender) {
  const dayGan = bazi.day.gan;
  const dayWx = wuxing.dayWx;
  const pattern = wuxing.pattern;

  const wxCharDesc = {
    '木': '仁慈正直，有进取心，性格温和而有主见',
    '火': '热情开朗，积极向上，重礼仪而光明磊落',
    '土': '踏实稳重，诚实守信，包容厚道而可靠',
    '金': '果断坚毅，重义气，做事有魄力而果决',
    '水': '聪明灵活，善于变通，足智多谋而圆融',
  };

  const dayunAdvice = {
    '身强': '命局偏强，宜克制泄耗。行财运、官杀运时事业顺利，忌印星比劫过旺。',
    '身弱': '命局偏弱，宜生扶帮助。行印运、比劫运时运势较佳，忌财星官杀过重。',
  };

  const careerMap = {
    '木': '适合教育、文化、创意、设计、出版、医疗等行业',
    '火': '适合传媒、互联网、电子科技、餐饮、演艺等行业',
    '土': '适合房地产、建筑、农业、矿业、保险等行业',
    '金': '适合金融、法律、机械、军警、外科医疗等行业',
    '水': '适合贸易、物流、旅游、咨询、传媒、公关等行业',
  };

  const healthMap = {
    '木': '注意肝胆、眼睛、筋骨方面的保养',
    '火': '注意心脏、血液循环、小肠方面的保养',
    '土': '注意脾胃、消化系统、肌肉方面的保养',
    '金': '注意肺部、呼吸系统、皮肤方面的保养',
    '水': '注意肾脏、泌尿系统、骨骼方面的保养',
  };

  const yearGan = bazi.year.gan;
  const yearZhi = bazi.year.zhi;

  const ganShiShen = {};
  ['year', 'month', 'hour'].forEach(pos => {
    ganShiShen[pos] = getShiShen(dayGan, bazi[pos].gan);
  });

  const zhiShiShen = {};
  ['year', 'month', 'day', 'hour'].forEach(pos => {
    zhiShiShen[pos] = getZhiShiShen(dayGan, bazi[pos].zhi);
  });

  let marriage = '';
  if (gender === '男') {
    const caiPos = ['year', 'month', 'day', 'hour'].find(p => getShiShen(dayGan, bazi[p].gan) === '正财' || getShiShen(dayGan, bazi[p].gan) === '偏财');
    marriage = caiPos ? '八字中有财星透出，异性缘较好' : '财星不显，感情方面需要多主动';
  } else {
    const guanPos = ['year', 'month', 'day', 'hour'].find(p => getShiShen(dayGan, bazi[p].gan) === '正官' || getShiShen(dayGan, bazi[p].gan) === '七杀');
    marriage = guanPos ? '八字中有官星透出，异性缘较好' : '官星不显，感情方面需要多主动';
  }

  return {
    personality: `日主${dayGan}${dayWx}，${wxCharDesc[dayWx]}。八字${pattern}，${dayunAdvice[pattern]}`,
    career: `五行喜${wuxing.xiShen}，${careerMap[wuxing.xiShen]}。事业发展方向宜向喜用神五行所属行业靠拢。`,
    marriage: `${marriage}。日支${bazi.day.zhi}为${zhiShiShen.day}，对婚姻关系有重要影响。`,
    health: `日主${dayWx}行，${healthMap[dayWx]}。平时宜注意养生，保持规律作息。`,
    summary: `此命日主${dayGan}${dayWx}，生于${yearGan}${yearZhi}年，八字${pattern}。五行${wuxing.strongest}旺${wuxing.weakest}弱，喜用神为${wuxing.yongShen}，忌神为${wuxing.jiShen}。一生运势起伏皆因五行流转，宜顺势而为。`,
  };
}

const lunarInfo = [
  0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
  0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
  0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
  0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
  0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
  0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
  0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
  0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
  0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
  0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,
  0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
  0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
  0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
  0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
  0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
  0x14b63,
];

function lYearDays(y) {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) sum += (lunarInfo[y - 1900] & i) ? 1 : 0;
  return sum + leapDays(y);
}

function leapMonth(y) { return lunarInfo[y - 1900] & 0xf; }
function leapDays(y) { if (leapMonth(y)) return (lunarInfo[y - 1900] & 0x10000) ? 30 : 29; return 0; }
function monthDays(y, m) { return (lunarInfo[y - 1900] & (0x10000 >> m)) ? 30 : 29; }

function solarToLunar(year, month, day) {
  const baseTime = Date.UTC(1900, 0, 31);
  const objTime = Date.UTC(year, month - 1, day);
  let offset = Math.floor((objTime - baseTime) / 86400000);
  let lunarYear, lunarMonth, lunarDay, isLeap = false;
  for (lunarYear = 1900; lunarYear < 2101 && offset > 0; lunarYear++) offset -= lYearDays(lunarYear);
  if (offset < 0) { offset += lYearDays(--lunarYear); }
  let leap = leapMonth(lunarYear);
  for (lunarMonth = 1; lunarMonth < 13 && offset > 0; lunarMonth++) {
    if (leap > 0 && lunarMonth === (leap + 1) && !isLeap) { --lunarMonth; isLeap = true; offset -= leapDays(lunarYear); }
    else { offset -= monthDays(lunarYear, lunarMonth); }
    if (isLeap && lunarMonth === (leap + 1)) isLeap = false;
  }
  if (offset === 0 && leap > 0 && lunarMonth === leap + 1) { if (isLeap) { isLeap = false; } else { isLeap = true; --lunarMonth; } }
  if (offset < 0) { offset += monthDays(lunarYear, --lunarMonth); }
  lunarDay = offset + 1;
  return { year: lunarYear, month: lunarMonth, day: lunarDay, isLeap };
}

function lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap = false) {
  const baseTime = Date.UTC(1900, 0, 31);
  let offset = 0;
  for (let y = 1900; y < lunarYear; y++) offset += lYearDays(y);
  const leap = leapMonth(lunarYear);
  for (let m = 1; m < lunarMonth; m++) { offset += monthDays(lunarYear, m); if (m === leap) offset += leapDays(lunarYear); }
  if (isLeap && lunarMonth === leap) offset += monthDays(lunarYear, lunarMonth);
  else if (leap > 0 && lunarMonth > leap && !isLeap) offset += leapDays(lunarYear);
  offset += lunarDay - 1;
  const solarDate = new Date(baseTime + offset * 86400000);
  return { year: solarDate.getUTCFullYear(), month: solarDate.getUTCMonth() + 1, day: solarDate.getUTCDate() };
}

function getJDN(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function getYearGanZhi(year) {
  const ganIndex = (year - 4) % 10;
  const zhiIndex = (year - 4) % 12;
  return { gan: TIAN_GAN[ganIndex < 0 ? ganIndex + 10 : ganIndex], zhi: DI_ZHI[zhiIndex < 0 ? zhiIndex + 12 : zhiIndex], ganIndex: ganIndex < 0 ? ganIndex + 10 : ganIndex, zhiIndex: zhiIndex < 0 ? zhiIndex + 12 : zhiIndex };
}

// 八字建月以节令切换，不直接按公历自然月。
// 这里按常用节令交接日近似处理：
// 小寒(1/6) 丑月、立春(2/4) 寅月、惊蛰(3/6) 卯月、清明(4/5) 辰月、
// 立夏(5/6) 巳月、芒种(6/6) 午月、小暑(7/7) 未月、立秋(8/8) 申月、
// 白露(9/8) 酉月、寒露(10/8) 戌月、立冬(11/8) 亥月、大雪(12/7) 子月。
function getBaziMonthOrder(solarMonth, solarDay) {
  const boundaries = {
    // 1/6 小寒前为子月，小寒后到立春前为丑月
    1: { day: 6, before: 10, after: 11 },
    2: { day: 4, before: 11, after: 0 },
    3: { day: 6, before: 0, after: 1 },
    4: { day: 5, before: 1, after: 2 },
    5: { day: 6, before: 2, after: 3 },
    6: { day: 6, before: 3, after: 4 },
    7: { day: 7, before: 4, after: 5 },
    8: { day: 8, before: 5, after: 6 },
    9: { day: 8, before: 6, after: 7 },
    10: { day: 8, before: 7, after: 8 },
    11: { day: 8, before: 8, after: 9 },
    12: { day: 7, before: 9, after: 10 },
  };
  const rule = boundaries[solarMonth];
  if (!rule) return 0;
  return solarDay >= rule.day ? rule.after : rule.before;
}

function getYearGanZhiBySolarDate(year, month, day) {
  // 八字年柱以立春为界，立春前仍按上一年计算。
  const adjustedYear = (month < 2 || (month === 2 && day < 4)) ? year - 1 : year;
  return getYearGanZhi(adjustedYear);
}

function getMonthGanZhi(yearGanIndex, solarMonth, solarDay) {
  const monthGanBase = ((yearGanIndex % 5) * 2 + 2) % 10;
  const monthOrder = getBaziMonthOrder(solarMonth, solarDay);
  const ganIndex = (monthGanBase + monthOrder) % 10;
  const zhiIndex = (2 + monthOrder) % 12;
  return { gan: TIAN_GAN[ganIndex], zhi: DI_ZHI[zhiIndex], ganIndex, zhiIndex };
}

function getDayGanZhi(year, month, day) {
  const jdn = getJDN(year, month, day);
  const ganIndex = (jdn + 9) % 10;
  const zhiIndex = (jdn + 1) % 12;
  return { gan: TIAN_GAN[ganIndex], zhi: DI_ZHI[zhiIndex], ganIndex, zhiIndex };
}

function getHourGanZhi(dayGanIndex, hour) {
  const hourGanBase = (dayGanIndex % 5) * 2;
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;
  const ganIndex = (hourGanBase + zhiIndex) % 10;
  return { gan: TIAN_GAN[ganIndex], zhi: DI_ZHI[zhiIndex], ganIndex, zhiIndex };
}

function getKongWang(ganIndex, zhiIndex) {
  const diff = ((zhiIndex - ganIndex) % 12 + 12) % 12;
  return DI_ZHI[(diff + 10) % 12] + DI_ZHI[(diff + 11) % 12];
}

function getShenSha(targetGan, targetZhi, refs = {}) {
  const {
    yearGan = '',
    yearZhi = '',
    monthZhi = '',
    dayGan = '',
    dayZhi = '',
    hourZhi = '',
    yearNayin = '',
    pillarKey = '',
  } = refs;

  const shensha = new Set();
  const refGans = [dayGan, yearGan].filter(Boolean);
  const refZhis = [dayZhi, yearZhi].filter(Boolean);

  const addByStemBranchMap = (name, map, stems = refGans) => {
    stems.forEach(stem => {
      if (map[stem] && map[stem].includes(targetZhi)) shensha.add(name);
    });
  };

  const addByBranchMap = (name, map, zhis = refZhis) => {
    zhis.forEach(branch => {
      if (map[branch] === targetZhi) shensha.add(name);
    });
  };

  addByStemBranchMap('天乙贵人', { '甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '申子', '己': '申子', '丙': '亥酉', '丁': '亥酉', '壬': '巳卯', '癸': '巳卯', '辛': '寅午' });
  addByStemBranchMap('太极贵人', { '甲': '子午', '乙': '子午', '丙': '卯酉', '丁': '卯酉', '戊': '辰戌丑未', '己': '辰戌丑未', '庚': '寅亥', '辛': '寅亥', '壬': '巳申', '癸': '巳申' });
  addByStemBranchMap('文昌贵人', { '甲': '巳', '乙': '午', '丙': '申', '丁': '酉', '戊': '申', '己': '酉', '庚': '亥', '辛': '子', '壬': '寅', '癸': '卯' });
  addByStemBranchMap('国印贵人', { '甲': '戌', '乙': '亥', '丙': '丑', '丁': '寅', '戊': '丑', '己': '寅', '庚': '辰', '辛': '巳', '壬': '未', '癸': '申' });
  addByStemBranchMap('天厨贵人', { '甲': '巳', '乙': '午', '丙': '巳', '丁': '午', '戊': '申', '己': '酉', '庚': '亥', '辛': '子', '壬': '寅', '癸': '卯' });
  addByStemBranchMap('词馆', { '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子' });
  addByStemBranchMap('禄神', { '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子' }, [dayGan].filter(Boolean));
  addByStemBranchMap('羊刃', { '甲': '卯', '乙': '寅', '丙': '午', '丁': '巳', '戊': '午', '己': '巳', '庚': '酉', '辛': '申', '壬': '子', '癸': '亥' }, [dayGan].filter(Boolean));
  addByStemBranchMap('学堂', { '甲': '亥', '乙': '午', '丙': '寅', '丁': '酉', '戊': '寅', '己': '酉', '庚': '巳', '辛': '子', '壬': '申', '癸': '卯' });
  addByStemBranchMap('金舆', { '甲': '辰', '乙': '巳', '丙': '未', '丁': '申', '戊': '未', '己': '申', '庚': '戌', '辛': '亥', '壬': '丑', '癸': '寅' });
  addByStemBranchMap('天官贵人', { '甲': '未', '乙': '辰', '丙': '巳', '丁': '寅', '戊': '巳', '己': '寅', '庚': '戌', '辛': '未', '壬': '申', '癸': '巳' });
  addByStemBranchMap('福星贵人', { '甲': '寅', '乙': '丑', '丙': '子', '丁': '亥', '戊': '申', '己': '未', '庚': '午', '辛': '巳', '壬': '辰', '癸': '卯' });
  addByStemBranchMap('红艳煞', { '甲': '午', '乙': '午', '丙': '寅', '丁': '未', '戊': '辰', '己': '辰', '庚': '戌', '辛': '酉', '壬': '子', '癸': '申' }, [dayGan].filter(Boolean));
  addByStemBranchMap('流霞', { '甲': '酉', '乙': '戌', '丙': '未', '丁': '申', '戊': '巳', '己': '午', '庚': '辰', '辛': '卯', '壬': '亥', '癸': '寅' }, [dayGan].filter(Boolean));

  addByBranchMap('桃花', { '申': '酉', '子': '酉', '辰': '酉', '寅': '卯', '午': '卯', '戌': '卯', '亥': '子', '卯': '子', '未': '子', '巳': '午', '酉': '午', '丑': '午' });
  addByBranchMap('驿马', { '申': '寅', '子': '寅', '辰': '寅', '寅': '申', '午': '申', '戌': '申', '亥': '巳', '卯': '巳', '未': '巳', '巳': '亥', '酉': '亥', '丑': '亥' });
  addByBranchMap('华盖', { '寅': '戌', '午': '戌', '戌': '戌', '申': '辰', '子': '辰', '辰': '辰', '巳': '丑', '酉': '丑', '丑': '丑', '亥': '未', '卯': '未', '未': '未' });
  addByBranchMap('将星', { '申': '子', '子': '子', '辰': '子', '寅': '午', '午': '午', '戌': '午', '亥': '卯', '卯': '卯', '未': '卯', '巳': '酉', '酉': '酉', '丑': '酉' });
  addByBranchMap('劫煞', { '申': '巳', '子': '巳', '辰': '巳', '寅': '亥', '午': '亥', '戌': '亥', '亥': '申', '卯': '申', '未': '申', '巳': '寅', '酉': '寅', '丑': '寅' });
  addByBranchMap('亡神', { '申': '亥', '子': '亥', '辰': '亥', '寅': '巳', '午': '巳', '戌': '巳', '亥': '寅', '卯': '寅', '未': '寅', '巳': '申', '酉': '申', '丑': '申' });
  addByBranchMap('灾煞', { '申': '午', '子': '午', '辰': '午', '寅': '子', '午': '子', '戌': '子', '亥': '酉', '卯': '酉', '未': '酉', '巳': '卯', '酉': '卯', '丑': '卯' });
  addByBranchMap('孤辰', { '亥': '寅', '子': '寅', '丑': '寅', '寅': '巳', '卯': '巳', '辰': '巳', '巳': '申', '午': '申', '未': '申', '申': '亥', '酉': '亥', '戌': '亥' }, [yearZhi].filter(Boolean));
  addByBranchMap('寡宿', { '亥': '戌', '子': '戌', '丑': '戌', '寅': '丑', '卯': '丑', '辰': '丑', '巳': '辰', '午': '辰', '未': '辰', '申': '未', '酉': '未', '戌': '未' }, [yearZhi].filter(Boolean));
  addByBranchMap('红鸾', { '子': '卯', '丑': '寅', '寅': '丑', '卯': '子', '辰': '亥', '巳': '戌', '午': '酉', '未': '申', '申': '未', '酉': '午', '戌': '巳', '亥': '辰' }, [yearZhi].filter(Boolean));
  addByBranchMap('天喜', { '子': '酉', '丑': '申', '寅': '未', '卯': '午', '辰': '巳', '巳': '辰', '午': '卯', '未': '寅', '申': '丑', '酉': '子', '戌': '亥', '亥': '戌' }, [yearZhi].filter(Boolean));

  if (['戌', '亥'].includes(targetZhi)) shensha.add('天罗');
  if (['辰', '巳'].includes(targetZhi)) shensha.add('地网');
  if (['庚辰', '庚戌', '壬辰', '戊戌'].includes(`${targetGan}${targetZhi}`)) shensha.add('魁罡');
  if (pillarKey === 'day' && ['甲辰', '乙亥', '丙辰', '丁酉', '戊午', '庚戌', '庚寅', '辛亥', '壬寅', '癸未'].includes(`${targetGan}${targetZhi}`)) {
    shensha.add('十灵');
  }
  if (pillarKey === 'day' && ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'].includes(`${targetGan}${targetZhi}`)) {
    shensha.add('阴差阳错');
  }
  if (pillarKey === 'day' && monthZhi) {
    const tianSheMap = {
      spring: ['戊寅'],
      summer: ['甲午'],
      autumn: ['戊申'],
      winter: ['甲子'],
    };
    const fourFeiMap = {
      spring: ['庚申', '辛酉'],
      summer: ['壬子', '癸亥'],
      autumn: ['甲寅', '乙卯'],
      winter: ['丙午', '丁巳'],
    };
    const tianZhuanMap = {
      spring: ['乙卯'],
      summer: ['丙午'],
      autumn: ['辛酉'],
      winter: ['壬子'],
    };
    const dayPillar = `${targetGan}${targetZhi}`;
    if (['寅', '卯', '辰'].includes(monthZhi) && tianSheMap.spring.includes(dayPillar)) shensha.add('天赦');
    if (['巳', '午', '未'].includes(monthZhi) && tianSheMap.summer.includes(dayPillar)) shensha.add('天赦');
    if (['申', '酉', '戌'].includes(monthZhi) && tianSheMap.autumn.includes(dayPillar)) shensha.add('天赦');
    if (['亥', '子', '丑'].includes(monthZhi) && tianSheMap.winter.includes(dayPillar)) shensha.add('天赦');
    if (['寅', '卯', '辰'].includes(monthZhi) && fourFeiMap.spring.includes(dayPillar)) shensha.add('四废日');
    if (['巳', '午', '未'].includes(monthZhi) && fourFeiMap.summer.includes(dayPillar)) shensha.add('四废日');
    if (['申', '酉', '戌'].includes(monthZhi) && fourFeiMap.autumn.includes(dayPillar)) shensha.add('四废日');
    if (['亥', '子', '丑'].includes(monthZhi) && fourFeiMap.winter.includes(dayPillar)) shensha.add('四废日');
    if (['寅', '卯', '辰'].includes(monthZhi) && tianZhuanMap.spring.includes(dayPillar)) shensha.add('天转');
    if (['巳', '午', '未'].includes(monthZhi) && tianZhuanMap.summer.includes(dayPillar)) shensha.add('天转');
    if (['申', '酉', '戌'].includes(monthZhi) && tianZhuanMap.autumn.includes(dayPillar)) shensha.add('天转');
    if (['亥', '子', '丑'].includes(monthZhi) && tianZhuanMap.winter.includes(dayPillar)) shensha.add('天转');
  }

  if (pillarKey === 'day' && ['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥'].includes(`${targetGan}${targetZhi}`)) {
    shensha.add('十恶大败');
  }

  if (pillarKey === 'hour' && ['乙丑', '己巳', '癸酉'].includes(`${targetGan}${targetZhi}`)) {
    shensha.add('金神');
  }

  const yearNayinElement = getNayinElement(yearNayin);
  const tongziBySeason = {
    springAutumn: ['寅', '子'],
    winterSummer: ['卯', '未', '辰'],
  };
  const tongziByNayin = {
    金木: ['午', '卯'],
    水火: ['酉', '戌'],
    土: ['辰', '巳'],
  };
  const tongziTargets = [dayZhi, hourZhi].filter(Boolean);
  if (['寅', '卯', '辰', '申', '酉', '戌'].includes(monthZhi) && tongziTargets.some(zhi => tongziBySeason.springAutumn.includes(zhi))) {
    shensha.add('童子煞');
  }
  if (['巳', '午', '未', '亥', '子', '丑'].includes(monthZhi) && tongziTargets.some(zhi => tongziBySeason.winterSummer.includes(zhi))) {
    shensha.add('童子煞');
  }
  if (['金', '木'].includes(yearNayinElement) && tongziTargets.some(zhi => tongziByNayin['金木'].includes(zhi))) {
    shensha.add('童子煞');
  }
  if (['水', '火'].includes(yearNayinElement) && tongziTargets.some(zhi => tongziByNayin['水火'].includes(zhi))) {
    shensha.add('童子煞');
  }
  if (yearNayinElement === '土' && tongziTargets.some(zhi => tongziByNayin['土'].includes(zhi))) {
    shensha.add('童子煞');
  }

  if (monthZhi) {
    const tianDeMap = { '寅': '丁', '卯': '申', '辰': '壬', '巳': '辛', '午': '亥', '未': '甲', '申': '癸', '酉': '寅', '戌': '丙', '亥': '乙', '子': '巳', '丑': '庚' };
    const yueDeMap = { '寅': '丙', '卯': '甲', '辰': '壬', '巳': '庚', '午': '丙', '未': '甲', '申': '壬', '酉': '庚', '戌': '丙', '亥': '甲', '子': '壬', '丑': '庚' };
    const tianDeHeMap = { '寅': '壬', '卯': '巳', '辰': '丁', '巳': '丙', '午': '寅', '未': '己', '申': '戊', '酉': '亥', '戌': '辛', '亥': '庚', '子': '申', '丑': '乙' };
    const xueRenMap = { '寅': '丑', '卯': '未', '辰': '寅', '巳': '申', '午': '卯', '未': '酉', '申': '辰', '酉': '戌', '戌': '巳', '亥': '亥', '子': '午', '丑': '子' };
    const tianYiXingMap = { '寅': '丑', '卯': '寅', '辰': '卯', '巳': '辰', '午': '巳', '未': '午', '申': '未', '酉': '申', '戌': '酉', '亥': '戌', '子': '亥', '丑': '子' };
    if (tianDeMap[monthZhi] === targetGan || tianDeMap[monthZhi] === targetZhi) shensha.add('天德贵人');
    if (yueDeMap[monthZhi] === targetGan || yueDeMap[monthZhi] === targetZhi) shensha.add('月德贵人');
    if (tianDeHeMap[monthZhi] === targetGan || tianDeHeMap[monthZhi] === targetZhi) shensha.add('天德合');
    if ({ '寅': '辛', '午': '辛', '戌': '辛', '申': '丁', '子': '丁', '辰': '丁', '巳': '乙', '酉': '乙', '丑': '乙', '亥': '己', '卯': '己', '未': '己' }[monthZhi] === targetGan) shensha.add('月德合');
    if (xueRenMap[monthZhi] === targetZhi) shensha.add('血刃');
    if (tianYiXingMap[monthZhi] === targetZhi) shensha.add('天医星');

    const dexiuMap = {
      '寅': ['丙', '丁', '戊', '癸'],
      '午': ['丙', '丁', '戊', '癸'],
      '戌': ['丙', '丁', '戊', '癸'],
      '申': ['壬', '癸', '戊', '己', '丙', '辛', '甲'],
      '子': ['壬', '癸', '戊', '己', '丙', '辛', '甲'],
      '辰': ['壬', '癸', '戊', '己', '丙', '辛', '甲'],
      '巳': ['庚', '辛', '乙'],
      '酉': ['庚', '辛', '乙'],
      '丑': ['庚', '辛', '乙'],
      '亥': ['甲', '乙', '丁', '壬'],
      '卯': ['甲', '乙', '丁', '壬'],
      '未': ['甲', '乙', '丁', '壬'],
    };
    if ((dexiuMap[monthZhi] || []).includes(targetGan)) shensha.add('德秀贵人');
  }

  return Array.from(shensha);
}

function calculateTrueSolarTime(year, month, day, hour, minute, longitude) {
  const dayOfYear = Math.floor((new Date(year, month - 1, day) - new Date(year, 0, 0)) / 86400000);
  const B = 2 * Math.PI * (dayOfYear - 81) / 365;
  const Et = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const timeDiff = Et / 60 + (120 - longitude) / 15;
  const trueHourDecimal = hour + minute / 60 - timeDiff;
  return { trueHour: Math.floor(trueHourDecimal), trueMinute: Math.round((trueHourDecimal - Math.floor(trueHourDecimal)) * 60), timeDiff: timeDiff * 60 };
}

exports.calculate = async (req, res) => {
  try {
    await assertQuota(req.user, 'chart');
    const { birthType = 'solar', year, month, day, hour = 0, minute = 0, longitude = 120, latitude = 30, region = '', name = '', gender = '男' } = req.body;
    if (!year || !month || !day) return res.json({ code: 400, msg: '请填写完整的出生日期' });

    let solarYear, solarMonth, solarDay, lunarYear, lunarMonth, lunarDay, isLeap = false;
    if (birthType === 'solar') {
      solarYear = parseInt(year); solarMonth = parseInt(month); solarDay = parseInt(day);
      const lunar = solarToLunar(solarYear, solarMonth, solarDay);
      lunarYear = lunar.year; lunarMonth = lunar.month; lunarDay = lunar.day; isLeap = lunar.isLeap;
    } else {
      lunarYear = parseInt(year); lunarMonth = parseInt(month); lunarDay = parseInt(day);
      isLeap = req.body.isLeapMonth === true || req.body.isLeapMonth === 1;
      const solar = lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap);
      solarYear = solar.year; solarMonth = solar.month; solarDay = solar.day;
    }

    const tst = calculateTrueSolarTime(solarYear, solarMonth, solarDay, parseInt(hour), parseInt(minute), parseFloat(longitude));
    const adjHour = tst.trueHour;

    const yearGZ = getYearGanZhiBySolarDate(solarYear, solarMonth, solarDay);
    const monthGZ = getMonthGanZhi(yearGZ.ganIndex, solarMonth, solarDay);
    const dayGZ = getDayGanZhi(solarYear, solarMonth, solarDay);
    const hourGZ = getHourGanZhi(dayGZ.ganIndex, adjHour);

    const shenshaRefs = {
      yearGan: yearGZ.gan,
      yearZhi: yearGZ.zhi,
      monthZhi: monthGZ.zhi,
      dayGan: dayGZ.gan,
      dayZhi: dayGZ.zhi,
      hourZhi: hourGZ.zhi,
      yearNayin: getNayin(yearGZ.gan, yearGZ.zhi),
    };
    const bazi = {
      year: { gan: yearGZ.gan, zhi: yearGZ.zhi, ganIndex: yearGZ.ganIndex, zhiIndex: yearGZ.zhiIndex, nayin: getNayin(yearGZ.gan, yearGZ.zhi), kong: getKongWang(yearGZ.ganIndex, yearGZ.zhiIndex), shensha: getShenSha(yearGZ.gan, yearGZ.zhi, { ...shenshaRefs, pillarKey: 'year' }) },
      month: { gan: monthGZ.gan, zhi: monthGZ.zhi, ganIndex: monthGZ.ganIndex, zhiIndex: monthGZ.zhiIndex, nayin: getNayin(monthGZ.gan, monthGZ.zhi), kong: getKongWang(monthGZ.ganIndex, monthGZ.zhiIndex), shensha: getShenSha(monthGZ.gan, monthGZ.zhi, { ...shenshaRefs, pillarKey: 'month' }) },
      day: { gan: dayGZ.gan, zhi: dayGZ.zhi, ganIndex: dayGZ.ganIndex, zhiIndex: dayGZ.zhiIndex, nayin: getNayin(dayGZ.gan, dayGZ.zhi), kong: getKongWang(dayGZ.ganIndex, dayGZ.zhiIndex), shensha: getShenSha(dayGZ.gan, dayGZ.zhi, { ...shenshaRefs, pillarKey: 'day' }) },
      hour: { gan: hourGZ.gan, zhi: hourGZ.zhi, ganIndex: hourGZ.ganIndex, zhiIndex: hourGZ.zhiIndex, nayin: getNayin(hourGZ.gan, hourGZ.zhi), kong: getKongWang(hourGZ.ganIndex, hourGZ.zhiIndex), shensha: getShenSha(hourGZ.gan, hourGZ.zhi, { ...shenshaRefs, pillarKey: 'hour' }) },
    };

    const shiShen = buildShiShenFromBazi(bazi);

    const wuxing = analyzeWuXing(bazi);

    const dayun = calcDaYun(yearGZ.ganIndex, monthGZ.ganIndex, monthGZ.zhiIndex, gender, solarYear, solarMonth, solarDay,	shenshaRefs);

    const currentYear = new Date().getFullYear();
    const currentAge = currentYear - solarYear;
    const liuNianStartYear = Number(dayun[0]?.startYear || currentYear - 2);
    const liuNianEndYear = Number(dayun[dayun.length - 1]?.endYear || (currentYear + 7));
    const liuNian = calcLiuNian(dayGZ.gan, liuNianStartYear, Math.max(liuNianEndYear - liuNianStartYear + 1, 10), shenshaRefs);
    const xiaoyun = calcXiaoYun(hourGZ.ganIndex, hourGZ.zhiIndex, gender, yearGZ.ganIndex, solarYear, currentYear);

    const interpretation = genInterpretation(bazi, wuxing, gender);

    const result = {
      name, gender,
      solar: { year: solarYear, month: solarMonth, day: solarDay, hour: parseInt(hour), minute: parseInt(minute) },
      lunar: { year: lunarYear, month: lunarMonth, day: lunarDay, isLeap },
      trueSolarTime: { hour: adjHour, minute: tst.trueMinute, diff: tst.timeDiff },
      bazi, shiShen, wuxing, dayun, liuNian, xiaoyun, interpretation,
      region, longitude, latitude,
    };

    const history = await db.BaziHistory.create({
      name, gender,
      birth_type: birthType === 'solar' ? '阳历' : '阴历',
      solar_year: solarYear, solar_month: solarMonth, solar_day: solarDay,
      solar_hour: parseInt(hour), solar_minute: parseInt(minute),
      lunar_year: lunarYear, lunar_month: lunarMonth, lunar_day: lunarDay,
      is_leap_month: isLeap ? 1 : 0,
      true_solar_time: `${adjHour}:${tst.trueMinute}`,
      longitude, latitude, region,
      year_gan: yearGZ.gan, year_zhi: yearGZ.zhi,
      month_gan: monthGZ.gan, month_zhi: monthGZ.zhi,
      day_gan: dayGZ.gan, day_zhi: dayGZ.zhi,
      hour_gan: hourGZ.gan, hour_zhi: hourGZ.zhi,
      year_kong: bazi.year.kong, month_kong: bazi.month.kong, day_kong: bazi.day.kong, hour_kong: bazi.hour.kong,
      year_shensha: JSON.stringify(bazi.year.shensha), month_shensha: JSON.stringify(bazi.month.shensha),
      day_shensha: JSON.stringify(bazi.day.shensha), hour_shensha: JSON.stringify(bazi.hour.shensha),
      user_id: req.user?.id || null,
    });
    result.historyId = history.id;
    await recordUsage(req, 'chart', `八字排盘: ${name || '匿名'}`);

    await log('xuanxue', `八字计算: ${name || '匿名'}, ${year}/${month}/${day}`, { req });

    res.json({ code: 200, data: result });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: '计算失败: ' + e.message });
  }
};

exports.structure = async (req, res) => {
  try {
    const sourceData = req.body?.sourceData;
    if (!sourceData || typeof sourceData !== 'object') {
      return res.json({ code: 400, msg: '缺少排盘原始数据' });
    }

    const compactSourceData = buildStructuredSourceData(sourceData);
    const fallbackStructured = buildFallbackStructuredResult(sourceData);
    const prompt = [
      '请基于下面这份已经完成计算的八字排盘原始数据，完成“排盘结果 + 规则分析结果”的结构化整理。',
      '只返回 JSON，不要输出 Markdown，不要输出代码块，不要补充额外说明。',
      'JSON 必须包含 patternType 字段，优先按月令主气取正八格：正官格、七杀格、正财格、偏财格、正印格、偏印格、食神格、伤官格；月令比劫可酌情写建禄格或月劫格；若确实无法稳定判定，再返回空字符串。',
      'JSON 必须包含 strongWeakType 字段，表示旺衰类型，如身强、身弱、偏强、偏弱、从强、从弱。',
      'JSON 必须包含 shishen 字段，并按 year/month/day/hour 返回每柱十神对象，每一项包含 gan（天干十神）和 zhi（地支本气十神）。',
      'JSON 必须包含 canggan 字段，并按 year/month/day/hour 返回地支藏干数组，每一项包含 gan 和 shishen。',
      'JSON 必须包含 shensha 字段，并按 year/month/day/hour 返回每柱对应的神煞名称数组。',
      JSON.stringify(compactSourceData),
    ].join('\n');

    try {
      const result = await callInternalContextChat({
        contextType: 'bazi_structuring',
        messages: [{ role: 'user', content: prompt }],
        timeoutMs: 20000,
      });

      let parsed;
      try {
        parsed = parseAiJson(result.text);
      } catch (error) {
        return res.json({
          code: 200,
          data: {
            structured: fallbackStructured,
            rawText: result.text,
            model: result.model,
            fallback: true,
            fallbackReason: `结构化结果解析失败: ${error.message}`,
          },
        });
      }

      res.json({
        code: 200,
        data: {
          structured: parsed,
          rawText: result.text,
          model: result.model,
          fallback: false,
        },
      });
    } catch (error) {
      res.json({
        code: 200,
        data: {
          structured: fallbackStructured,
          rawText: '',
          model: '',
          fallback: true,
          fallbackReason: error.message,
        },
      });
    }
  } catch (e) {
    res.json({ code: e.statusCode || 500, msg: e.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const where = { deleted_at: null };
    if (req.user) where.user_id = req.user.id;
    const { count, rows } = await db.BaziHistory.findAndCountAll({ where, order: [['created_at', 'DESC']], offset: (parseInt(page) - 1) * parseInt(pageSize), limit: parseInt(pageSize) });
    const list = rows.map(r => {
      const session = parseAiSession(r.ai_session);
      const userMessages = session?.displayMessages?.filter(item => item.role === 'user') || [];
      const assistantMessages = session?.displayMessages?.filter(item => item.role === 'assistant') || [];
      return {
        id: r.id,
        name: r.name,
        gender: r.gender,
        birthDate: `${r.solar_year}-${String(r.solar_month).padStart(2, '0')}-${String(r.solar_day).padStart(2, '0')}`,
        bazi: `${r.year_gan}${r.year_zhi} ${r.month_gan}${r.month_zhi} ${r.day_gan}${r.day_zhi} ${r.hour_gan}${r.hour_zhi}`,
        createdAt: r.created_at,
        latestQuestion: userMessages.slice(-1)[0]?.content || '',
        latestAnswer: assistantMessages.slice(-1)[0]?.content || '',
        messageCount: session?.displayMessages?.length || 0,
        year: { gan: r.year_gan, zhi: r.year_zhi },
        month: { gan: r.month_gan, zhi: r.month_zhi },
        day: { gan: r.day_gan, zhi: r.day_zhi },
        hour: { gan: r.hour_gan, zhi: r.hour_zhi },
      };
    });
    res.json({ code: 200, data: { list, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (e) { res.json({ code: 500, msg: e.message }); }
};

exports.getHistoryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.BaziHistory.findOne({ where: { id, user_id: req.user.id, deleted_at: null } });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    const historyBazi = {
      year: { gan: history.year_gan, zhi: history.year_zhi },
      month: { gan: history.month_gan, zhi: history.month_zhi },
      day: { gan: history.day_gan, zhi: history.day_zhi },
      hour: { gan: history.hour_gan, zhi: history.hour_zhi },
    };
    const yearGZ = getYearGanZhiBySolarDate(history.solar_year, history.solar_month, history.solar_day);
    const monthGZ = getMonthGanZhi(yearGZ.ganIndex, history.solar_month, history.solar_day);
    const dayGZ = getDayGanZhi(history.solar_year, history.solar_month, history.solar_day);
    const hourGZ = getHourGanZhi(dayGZ.ganIndex, history.solar_hour);
    const shiShen = buildShiShenFromBazi({
      year: { gan: history.year_gan, zhi: history.year_zhi },
      month: { gan: history.month_gan, zhi: history.month_zhi },
      day: { gan: history.day_gan, zhi: history.day_zhi },
      hour: { gan: history.hour_gan, zhi: history.hour_zhi },
    });
    const wuxing = analyzeWuXing(historyBazi);
    const currentYear = new Date().getFullYear();
    const shenshaRefs = {
      yearGan: history.year_gan,
      yearZhi: history.year_zhi,
      monthZhi: history.month_zhi,
      dayGan: history.day_gan,
      dayZhi: history.day_zhi,
      hourZhi: history.hour_zhi,
      yearNayin: getNayin(history.year_gan, history.year_zhi),
    };
    const dayun = calcDaYun(yearGZ.ganIndex, monthGZ.ganIndex, monthGZ.zhiIndex, history.gender, history.solar_year, history.solar_month, history.solar_day, shenshaRefs);
    const liuNianStartYear = Number(dayun[0]?.startYear || currentYear - 2);
    const liuNianEndYear = Number(dayun[dayun.length - 1]?.endYear || (currentYear + 7));
    const liuNian = calcLiuNian(dayGZ.gan, liuNianStartYear, Math.max(liuNianEndYear - liuNianStartYear + 1, 10), shenshaRefs);
    const xiaoyun = calcXiaoYun(hourGZ.ganIndex, hourGZ.zhiIndex, history.gender, yearGZ.ganIndex, history.solar_year, currentYear);
    res.json({
      code: 200,
      data: {
        id: history.id, name: history.name, gender: history.gender, birthType: history.birth_type,
        solar: { year: history.solar_year, month: history.solar_month, day: history.solar_day, hour: history.solar_hour, minute: history.solar_minute },
        lunar: { year: history.lunar_year, month: history.lunar_month, day: history.lunar_day, isLeap: history.is_leap_month },
        trueSolarTime: history.true_solar_time, region: history.region, longitude: history.longitude, latitude: history.latitude,
        bazi: {
          year: { gan: history.year_gan, zhi: history.year_zhi, kong: history.year_kong, shensha: getShenSha(history.year_gan, history.year_zhi, { ...shenshaRefs, pillarKey: 'year' }) },
          month: { gan: history.month_gan, zhi: history.month_zhi, kong: history.month_kong, shensha: getShenSha(history.month_gan, history.month_zhi, { ...shenshaRefs, pillarKey: 'month' }) },
          day: { gan: history.day_gan, zhi: history.day_zhi, kong: history.day_kong, shensha: getShenSha(history.day_gan, history.day_zhi, { ...shenshaRefs, pillarKey: 'day' }) },
          hour: { gan: history.hour_gan, zhi: history.hour_zhi, kong: history.hour_kong, shensha: getShenSha(history.hour_gan, history.hour_zhi, { ...shenshaRefs, pillarKey: 'hour' }) },
        },
        shiShen,
        wuxing,
        dayun,
        liuNian,
        xiaoyun,
        aiSession: parseAiSession(history.ai_session),
        createdAt: history.created_at,
      },
    });
  } catch (e) { res.json({ code: 500, msg: e.message }); }
};

exports.saveSession = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.BaziHistory.findOne({ where: { id, user_id: req.user.id, deleted_at: null } });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    const session = normalizeAiSession(req.body?.session);
    if (!session) return res.json({ code: 400, msg: '会话数据无效' });
    await history.update({ ai_session: JSON.stringify(session) });
    res.json({ code: 200, msg: '保存成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.deleteHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.BaziHistory.findOne({ where: { id, user_id: req.user.id, deleted_at: null } });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    await history.update({ deleted_at: new Date() });
    await log('xuanxue', `删除八字记录ID:${id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) { res.json({ code: 500, msg: e.message }); }
};

exports.inferShichen = async (req, res) => {
  try {
    const { name = '', gender = '男', birthType = 'solar', year, month, day, events = [] } = req.body;
    if (!year || !month || !day) return res.json({ code: 400, msg: '请填写完整的出生日期' });
    if (!events || !events.length) return res.json({ code: 400, msg: '请至少提供一个历史事件' });

    let solarY = parseInt(year); let solarM = parseInt(month); let solarD = parseInt(day);
    if (birthType === 'lunar') {
      const solar = lunarToSolar(solarY, solarM, solarD, false);
      solarY = solar.year; solarM = solar.month; solarD = solar.day;
    }

    const y = solarY; const m = solarM; const d = solarD;
    const eventTexts = events.map(e => `${e.year}年：${e.description}`).join('；');

    // 计算年月日柱（固定，不随时辰变化）
    const yearGZ = getYearGanZhiBySolarDate(y, m, d);
    const monthGZ = getMonthGanZhi(yearGZ.ganIndex, m, d);
    const dayGZ = getDayGanZhi(y, m, d);
    const dayNayin = getNayin(dayGZ.gan, dayGZ.zhi);
    const dayMaster = dayGZ.gan;

    // 日柱十神
    const getHourGanShishen = (hourGan) => getShiShen(dayMaster, hourGan);

    // 时辰 -> 代表小时映射。申时为 15:00-17:00，未时为 13:00-15:00。
    const SHICHEN_HOURS = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
    const shichenTable = DI_ZHI.map((zhi, idx) => {
      const hour = SHICHEN_HOURS[idx];
      const hourGZ = getHourGanZhi(dayGZ.ganIndex, hour);
      return {
        shichen: zhi + '时',
        shichenIdx: idx,
        timeRange: `${String(hour).padStart(2, '0')}:00-${String((hour + 2) % 24).padStart(2, '0')}:00`,
        pillars: `${yearGZ.gan}${yearGZ.zhi} ${monthGZ.gan}${monthGZ.zhi} ${dayGZ.gan}${dayGZ.zhi} ${hourGZ.gan}${hourGZ.zhi}`,
        hourNayin: getNayin(hourGZ.gan, hourGZ.zhi),
        hourShishen: `${getHourGanShishen(hourGZ.gan)}（天干）${getZhiShiShen(dayMaster, hourGZ.zhi)}（地支）`,
      };
    });

    // 排大运（不随时辰变）
    let dayunText = '';
    let dayunYearRanges = [];
    try {
      const dayun = calcDaYun(yearGZ.ganIndex, monthGZ.ganIndex, monthGZ.zhiIndex, gender, y, m, d, {});
      if (dayun && dayun.length) {
        dayunYearRanges = dayun.slice(0, 8).map(du => ({ startYear: du.startYear, endYear: du.endYear, ganZhi: du.ganZhi }));
        dayunText = dayun.slice(0, 8).map(du =>
          `${du.startYear || '-'}年~${du.endYear || '-'}年 ${du.ganZhi || ''}运`
        ).join('\n');
      }
    } catch {}

    // 事件对应的流年和大运信息
    const eventAnalysis = events.map(e => {
      const eventYear = parseInt(e.year);
      const du = dayunYearRanges.find(r => eventYear >= r.startYear && eventYear <= r.endYear);
      const duInfo = du ? `（处于${du.ganZhi}大运，${du.startYear}~${du.endYear}）` : '（大运信息未匹配）';
      // 流年干支
      const lnGZ = getYearGanZhi(eventYear);
      return `- ${e.year}年：${e.description}\n  流年：${lnGZ.gan}${lnGZ.zhi} ${duInfo}`;
    }).join('\n');

    const prompt = `## 固定命盘
出生：${y}年${m}月${d}日  性别：${gender}  日主：${dayMaster}
年柱：${yearGZ.gan}${yearGZ.zhi}（纳音${getNayin(yearGZ.gan, yearGZ.zhi)}）
月柱：${monthGZ.gan}${monthGZ.zhi}（纳音${getNayin(monthGZ.gan, monthGZ.zhi)}）
日柱：${dayGZ.gan}${dayGZ.zhi}（纳音${dayNayin}）

## 大运排盘
${dayunText}

## 历史事件（含流年干支）
${eventAnalysis}

## 12 时辰候选
${shichenTable.map(s => `${s.shichen}（${s.timeRange}）
  四柱：${s.pillars}
  时柱纳音：${s.hourNayin}
  时柱十神：${s.hourShishen}`).join('\n')}

## 评分指引
你要对这 12 个时辰打分（0-100），选出 top 3。

**事件是已经真实发生的，必然有 1-2 个时辰高度吻合（80+ 分）。请不要过于保守。**

事件与时辰的对应逻辑：
1. **事业/工作变动**：看事件年份流年干支是否与时柱十神（官杀、财星）呼应，是否正好处于关键大运节点
2. **婚姻/感情**：看流年是否合动时柱桃花，时柱财官是否在事件年份被引动
3. **生育**：看时柱子女星（食伤）在事件年份是否被流年引动
4. **破财/健康/家庭变故**：看流年是否冲克时柱、或大运交接年份
5. **学业/考试**：看时柱印星是否在事件年份为旺

**时柱纳音特性**：
- 纳音克日主 = 压力、竞争、变动
- 纳音生日主 = 贵人、机遇、顺遂
- 纳音同日主 = 平稳积累

请在内心快速过一遍：事件年份流年干支配上每个时辰 → 哪个时辰的十神能解释最多事件 → 该时辰给 80+ 分 → 次优给 60-70 → 第三名给 40-55。
同一份出生日期、性别和历史事件，必须给出稳定一致的排序；相同的输入必须产出完全相同的 top 3 排序，不可因措辞细微变化随机更换第一名。请严格按照事件与时柱的命理逻辑推导，不要做任何随机猜测。

返回 JSON（只 top 3，只输出 JSON，不要任何额外的文字。reason 中不要包含换行和引号）：
{
  "candidates": [
    { "shichen": "X时", "shichenIdx": N, "timeRange": "HH:00-HH:00", "score": 88, "reason": "2-3句推理，一行写完不要换行" }
  ],
  "suggested": { "shichen": "X时", "shichenIdx": N },
  "analysis": "1句话整体判断"
}`;

    const aiResult = await callInternalContextChat({
      contextType: 'bazi_shichen_inference',
      messages: [{ role: 'user', content: prompt }],
      model: '',
      timeoutMs: 360000,
      temperature: 0,
    });

    let result;
    try {
      result = parseAiJson(aiResult.text || aiResult);
      // 修正 AI 可能返回错误的 shichenIdx
      if (result?.candidates) {
        result.candidates = result.candidates.map(c => {
          const correctIdx = DI_ZHI.findIndex(z => c.shichen && c.shichen.startsWith(z));
          if (correctIdx >= 0 && c.shichenIdx !== correctIdx) {
            c.shichenIdx = correctIdx;
          }
          const idx = Number(c.shichenIdx);
          if (Number.isFinite(idx) && shichenTable[idx]) {
            c.shichenIdx = idx;
            c.shichen = shichenTable[idx].shichen;
            c.timeRange = shichenTable[idx].timeRange;
            c.hour = SHICHEN_HOURS[idx];
          }
          c.score = Math.max(0, Math.min(100, Number(c.score) || 0));
          return c;
        }).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0)).slice(0, 3);
      }
      if (result?.candidates?.length) {
        result.suggested = {
          shichen: result.candidates[0].shichen,
          shichenIdx: result.candidates[0].shichenIdx,
          hour: result.candidates[0].hour,
        };
      } else if (result?.suggested) {
        const correctIdx = DI_ZHI.findIndex(z => result.suggested.shichen && result.suggested.shichen.startsWith(z));
        if (correctIdx >= 0) {
          result.suggested.shichenIdx = correctIdx;
          result.suggested.hour = SHICHEN_HOURS[correctIdx];
        }
      }
    } catch (parseErr) {
      console.error('时辰反推 JSON 解析失败，原始内容:', (aiResult.text || '').substring(0, 500));
      return res.json({ code: 500, msg: 'AI 返回内容格式异常，请重试' });
    }

    // 写入排盘记录，使玄学日志页可见
    try {
      const suggestedIdx = Number(result?.suggested?.shichenIdx ?? result?.candidates?.[0]?.shichenIdx ?? 0);
      const inferredHour = Number.isFinite(suggestedIdx) ? (SHICHEN_HOURS[suggestedIdx] ?? 12) : 12;
      const hourGZ = getHourGanZhi(dayGZ.ganIndex, inferredHour);
      const sessionData = {
        displayMessages: [
          { role: 'user', content: `时辰反推请求：${eventTexts}` },
          { role: 'assistant', content: `推断结果：最可能时辰为 ${result?.suggested?.shichen || '未知'}，匹配度 ${result?.candidates?.[0]?.score || '?'}%。${result?.analysis || ''}` },
        ],
        shichenResult: result,
        events,
      };
      await db.BaziHistory.create({
        name, gender,
        birth_type: '阳历',
        solar_year: y, solar_month: m, solar_day: d,
        solar_hour: inferredHour, solar_minute: 0,
        year_gan: yearGZ.gan, year_zhi: yearGZ.zhi,
        month_gan: monthGZ.gan, month_zhi: monthGZ.zhi,
        day_gan: dayGZ.gan, day_zhi: dayGZ.zhi,
        hour_gan: hourGZ.gan, hour_zhi: hourGZ.zhi,
        ai_session: JSON.stringify(sessionData),
        user_id: req.user?.id || null,
      });
    } catch { /* 日志记录不影响主流程 */ }

    await log('xuanxue', `时辰反推: ${name || '匿名'}, ${y}/${m}/${d}, 事件${events.length}个`, { req });
    res.json({ code: 200, data: result });
  } catch (e) {
    console.error('时辰反推失败:', e.message || e);
    const isTimeout = e.message && (e.message.includes('timeout') || e.message.includes('ETIMEDOUT') || e.message.includes('504'));
    res.json({ code: 500, msg: isTimeout ? '反推超时，AI 分析时间过长，请减少事件条数后重试，或稍后再试' : '时辰反推失败: ' + (e.message || '未知错误') });
  }
};
