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
    nayin: session.nayin && typeof session.nayin === 'object' ? session.nayin : {},
    dayMaster: typeof session.dayMaster === 'string' ? session.dayMaster : '',
    pattern: typeof session.pattern === 'string' ? session.pattern : '',
    usefulGod: typeof session.usefulGod === 'string' ? session.usefulGod : '',
    avoidGod: typeof session.avoidGod === 'string' ? session.avoidGod : '',
    wuxingSummary: Array.isArray(session.wuxingSummary) ? session.wuxingSummary.slice(0, 20) : [],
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
  const trimmed = String(text || '').trim();
  const clean = trimmed.startsWith('```')
    ? trimmed.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim()
    : trimmed;
  const jsonText = clean.match(/\{[\s\S]*\}/)?.[0] || clean;
  return JSON.parse(jsonText);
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

const SHISHEN_NAME = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'];

function getShiShen(dayGan, targetGan) {
  const dayIdx = TIAN_GAN.indexOf(dayGan);
  const targetIdx = TIAN_GAN.indexOf(targetGan);
  const dayWx = dayIdx % 5;
  const targetWx = targetIdx % 5;
  const isSame = dayIdx % 2 === targetIdx % 2;
  const diff = (targetWx - dayWx + 5) % 5;
  const base = diff * 2;
  return isSame ? SHISHEN_NAME[base] : SHISHEN_NAME[base + 1];
}

function calcDaYun(yearGanIndex, baziMonthGanIndex, baziMonthZhiIndex, gender, solarYear) {
  const isYangYear = yearGanIndex % 2 === 0;
  const isMale = gender === '男';
  const forward = (isYangYear && isMale) || (!isYangYear && !isMale);

  const startAge = forward ? (3 - (baziMonthZhiIndex % 3)) % 3 || 3 : ((baziMonthZhiIndex % 3) || 3);

  const dayunList = [];
  for (let i = 0; i < 8; i++) {
    const step = forward ? (i + 1) : -(i + 1);
    const ganIdx = ((baziMonthGanIndex + step) % 10 + 10) % 10;
    const zhiIdx = ((baziMonthZhiIndex + step) % 12 + 12) % 12;
    const age = startAge + i * 10;
    if (age > 120) break;
    dayunList.push({
      gan: TIAN_GAN[ganIdx],
      zhi: DI_ZHI[zhiIdx],
      ganZhi: TIAN_GAN[ganIdx] + DI_ZHI[zhiIdx],
      startAge: age,
      endAge: age + 9,
      startYear: solarYear + age,
      endYear: solarYear + age + 9,
    });
  }
  return dayunList;
}

function calcLiuNian(dayGan, startYear, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const y = startYear + i;
    const ganIdx = (y - 4) % 10;
    const zhiIdx = (y - 4) % 12;
    const gan = TIAN_GAN[ganIdx < 0 ? ganIdx + 10 : ganIdx];
    const zhi = DI_ZHI[zhiIdx < 0 ? zhiIdx + 12 : zhiIdx];
    list.push({ year: y, gan, zhi, ganZhi: gan + zhi });
  }
  return list;
}

function analyzeWuXing(bazi) {
  const count = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
  const sources = [];

  ['year', 'month', 'day', 'hour'].forEach(pos => {
    const gWx = GAN_WUXING[bazi[pos].gan];
    const zWx = ZHI_WUXING[bazi[pos].zhi];
    count[gWx]++;
    count[zWx]++;
    sources.push({ pos, type: '天干', char: bazi[pos].gan, wuxing: gWx });
    sources.push({ pos, type: '地支', char: bazi[pos].zhi, wuxing: zWx });
    (ZHI_CANGGAN[bazi[pos].zhi] || []).forEach(cg => {
      count[GAN_WUXING[cg]] += 0.3;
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

  const strength = count[dayWx] + count[shengWo[dayWx]];
  const weakness = count[keWo[dayWx]] + count[woSheng[dayWx]];

  return {
    count: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    percent: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v / total * 100)])),
    dayWx,
    strongest,
    weakest,
    pattern: strength >= weakness ? '身强' : '身弱',
    yongShen: strength >= weakness ? woSheng[dayWx] : shengWo[dayWx],
    xiShen: strength >= weakness ? weakest : dayWx,
    jiShen: strength >= weakness ? keWo[dayWx] : woKe[dayWx],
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
    zhiShiShen[pos] = getShiShen(dayGan, bazi[pos].zhi);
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
  const baseDate = new Date(1900, 0, 31);
  const objDate = new Date(year, month - 1, day);
  let offset = Math.floor((objDate - baseDate) / 86400000);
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
  const baseDate = new Date(1900, 0, 31);
  let offset = 0;
  for (let y = 1900; y < lunarYear; y++) offset += lYearDays(y);
  const leap = leapMonth(lunarYear);
  for (let m = 1; m < lunarMonth; m++) { offset += monthDays(lunarYear, m); if (m === leap) offset += leapDays(lunarYear); }
  if (isLeap && lunarMonth === leap) offset += monthDays(lunarYear, lunarMonth);
  else if (leap > 0 && lunarMonth > leap && !isLeap) offset += leapDays(lunarYear);
  offset += lunarDay - 1;
  const solarDate = new Date(baseDate.getTime() + offset * 86400000);
  return { year: solarDate.getFullYear(), month: solarDate.getMonth() + 1, day: solarDate.getDate() };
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

function getMonthGanZhi(yearGanIndex, solarMonth) {
  const monthGanBase = ((yearGanIndex % 5) * 2 + 2) % 10;
  const baziMonth = solarMonth >= 2 ? solarMonth - 1 : 12;
  const ganIndex = (monthGanBase + baziMonth - 1) % 10;
  const zhiIndex = (baziMonth + 1) % 12;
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

function getShenSha(gan, zhi, ganIndex, zhiIndex, yearZhi) {
  const shensha = [];
  const tianYiMap = { '甲': '丑未', '戊': '丑未', '乙': '申子', '己': '申子', '丙': '亥酉', '丁': '亥酉', '壬': '巳卯', '癸': '巳卯', '庚': '丑未', '辛': '寅午' };
  if (tianYiMap[gan] && tianYiMap[gan].includes(zhi)) shensha.push('天乙贵人');
  const wenChang = { '甲': '巳', '乙': '午', '丙': '申', '丁': '酉', '戊': '申', '己': '酉', '庚': '亥', '辛': '子', '壬': '寅', '癸': '卯' };
  if (wenChang[gan] === zhi) shensha.push('文昌');
  const luShen = { '甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子' };
  if (luShen[gan] === zhi) shensha.push('禄神');
  const yangRen = { '甲': '卯', '乙': '寅', '丙': '午', '丁': '巳', '戊': '午', '己': '巳', '庚': '酉', '辛': '申', '壬': '子', '癸': '亥' };
  if (yangRen[gan] === zhi) shensha.push('羊刃');
  const huaGaiMap = { '寅': '戌', '午': '戌', '戌': '戌', '申': '辰', '子': '辰', '辰': '辰', '巳': '丑', '酉': '丑', '丑': '丑', '亥': '未', '卯': '未', '未': '未' };
  if (huaGaiMap[yearZhi] === zhi) shensha.push('华盖');
  return shensha;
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

    const yearGZ = getYearGanZhi(solarYear);
    const monthGZ = getMonthGanZhi(yearGZ.ganIndex, solarMonth);
    const dayGZ = getDayGanZhi(solarYear, solarMonth, solarDay);
    const hourGZ = getHourGanZhi(dayGZ.ganIndex, adjHour);

    const bazi = {
      year: { gan: yearGZ.gan, zhi: yearGZ.zhi, ganIndex: yearGZ.ganIndex, zhiIndex: yearGZ.zhiIndex, nayin: getNayin(yearGZ.gan, yearGZ.zhi), kong: getKongWang(yearGZ.ganIndex, yearGZ.zhiIndex), shensha: getShenSha(yearGZ.gan, yearGZ.zhi, yearGZ.ganIndex, yearGZ.zhiIndex, yearGZ.zhi) },
      month: { gan: monthGZ.gan, zhi: monthGZ.zhi, ganIndex: monthGZ.ganIndex, zhiIndex: monthGZ.zhiIndex, nayin: getNayin(monthGZ.gan, monthGZ.zhi), kong: getKongWang(monthGZ.ganIndex, monthGZ.zhiIndex), shensha: getShenSha(monthGZ.gan, monthGZ.zhi, monthGZ.ganIndex, monthGZ.zhiIndex, yearGZ.zhi) },
      day: { gan: dayGZ.gan, zhi: dayGZ.zhi, ganIndex: dayGZ.ganIndex, zhiIndex: dayGZ.zhiIndex, nayin: getNayin(dayGZ.gan, dayGZ.zhi), kong: getKongWang(dayGZ.ganIndex, dayGZ.zhiIndex), shensha: getShenSha(dayGZ.gan, dayGZ.zhi, dayGZ.ganIndex, dayGZ.zhiIndex, yearGZ.zhi) },
      hour: { gan: hourGZ.gan, zhi: hourGZ.zhi, ganIndex: hourGZ.ganIndex, zhiIndex: hourGZ.zhiIndex, nayin: getNayin(hourGZ.gan, hourGZ.zhi), kong: getKongWang(hourGZ.ganIndex, hourGZ.zhiIndex), shensha: getShenSha(hourGZ.gan, hourGZ.zhi, hourGZ.ganIndex, hourGZ.zhiIndex, yearGZ.zhi) },
    };

    const shiShen = {};
    ['year', 'month', 'day', 'hour'].forEach(pos => {
      shiShen[pos] = {
        gan: getShiShen(dayGZ.gan, bazi[pos].gan),
        zhi: getShiShen(dayGZ.gan, bazi[pos].zhi),
        cangGan: (ZHI_CANGGAN[bazi[pos].zhi] || []).map(cg => ({ gan: cg, shiShen: getShiShen(dayGZ.gan, cg) })),
      };
    });

    const wuxing = analyzeWuXing(bazi);

    const dayun = calcDaYun(yearGZ.ganIndex, monthGZ.ganIndex, monthGZ.zhiIndex, gender, solarYear);

    const currentYear = new Date().getFullYear();
    const currentAge = currentYear - solarYear;
    const liuNian = calcLiuNian(dayGZ.gan, currentYear - 2, 5);

    const interpretation = genInterpretation(bazi, wuxing, gender);

    const result = {
      name, gender,
      solar: { year: solarYear, month: solarMonth, day: solarDay, hour: parseInt(hour), minute: parseInt(minute) },
      lunar: { year: lunarYear, month: lunarMonth, day: lunarDay, isLeap },
      trueSolarTime: { hour: adjHour, minute: tst.trueMinute, diff: tst.timeDiff },
      bazi, shiShen, wuxing, dayun, liuNian, interpretation,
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

    const prompt = [
      '请基于下面这份已经完成计算的八字排盘原始数据，完成“排盘结果 + 规则分析结果”的结构化整理。',
      '只返回 JSON，不要输出 Markdown，不要输出代码块，不要补充额外说明。',
      JSON.stringify(sourceData),
    ].join('\n');

    const result = await callInternalContextChat({
      contextType: 'bazi_structuring',
      messages: [{ role: 'user', content: prompt }],
    });

    let parsed;
    try {
      parsed = parseAiJson(result.text);
    } catch (error) {
      return res.json({ code: 500, msg: `结构化结果解析失败: ${error.message}` });
    }

    res.json({
      code: 200,
      data: {
        structured: parsed,
        rawText: result.text,
        model: result.model,
      },
    });
  } catch (e) {
    res.json({ code: e.statusCode || 500, msg: e.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const where = {};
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
    const history = await db.BaziHistory.findOne({ where: { id, user_id: req.user.id } });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    res.json({
      code: 200,
      data: {
        id: history.id, name: history.name, gender: history.gender, birthType: history.birth_type,
        solar: { year: history.solar_year, month: history.solar_month, day: history.solar_day, hour: history.solar_hour, minute: history.solar_minute },
        lunar: { year: history.lunar_year, month: history.lunar_month, day: history.lunar_day, isLeap: history.is_leap_month },
        trueSolarTime: history.true_solar_time, region: history.region, longitude: history.longitude, latitude: history.latitude,
        bazi: {
          year: { gan: history.year_gan, zhi: history.year_zhi, kong: history.year_kong, shensha: JSON.parse(history.year_shensha || '[]') },
          month: { gan: history.month_gan, zhi: history.month_zhi, kong: history.month_kong, shensha: JSON.parse(history.month_shensha || '[]') },
          day: { gan: history.day_gan, zhi: history.day_zhi, kong: history.day_kong, shensha: JSON.parse(history.day_shensha || '[]') },
          hour: { gan: history.hour_gan, zhi: history.hour_zhi, kong: history.hour_kong, shensha: JSON.parse(history.hour_shensha || '[]') },
        },
        aiSession: parseAiSession(history.ai_session),
        createdAt: history.created_at,
      },
    });
  } catch (e) { res.json({ code: 500, msg: e.message }); }
};

exports.saveSession = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.BaziHistory.findOne({ where: { id, user_id: req.user.id } });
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
    const where = { id, user_id: req.user.id };
    const result = await db.BaziHistory.destroy({ where });
    if (!result) return res.json({ code: 404, msg: '记录不存在' });
    await log('xuanxue', `删除八字记录ID:${id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) { res.json({ code: 500, msg: e.message }); }
};
