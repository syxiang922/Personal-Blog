const db = require('../models');
const { log } = require('../services/logService');
const { assertQuota, recordUsage } = require('./xuanxueQuotaService');

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const GONG_NAMES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'];

const NAYIN_WUXING = [
  '金','火','木','土','金','火','水','土','金','火',
  '水','土','火','木','水','金','火','木','土','金',
  '火','水','土','金','木','水','土','火','木','水',
];

const WUXING_JU = { '金': 4, '木': 3, '水': 2, '火': 6, '土': 5 };

const ZIWEI_XI = [
  { name: '紫微', offset: 0 },
  { name: '天机', offset: 1 },
  { name: '太阳', offset: 3 },
  { name: '武曲', offset: 4 },
  { name: '天同', offset: 5 },
  { name: '廉贞', offset: 8 },
];

const TIANFU_XI = [
  { name: '天府', offset: 0 },
  { name: '太阴', offset: 1 },
  { name: '贪狼', offset: 2 },
  { name: '巨门', offset: 3 },
  { name: '天相', offset: 4 },
  { name: '天梁', offset: 5 },
  { name: '七杀', offset: 6 },
  { name: '破军', offset: 10 },
];

const SI_HUA = {
  '甲': { lu: '廉贞', quan: '破军', ke: '武曲', ji: '太阳' },
  '乙': { lu: '天机', quan: '天梁', ke: '紫微', ji: '太阴' },
  '丙': { lu: '天同', quan: '天机', ke: '文昌', ji: '廉贞' },
  '丁': { lu: '太阴', quan: '天同', ke: '天机', ji: '巨门' },
  '戊': { lu: '贪狼', quan: '太阴', ke: '右弼', ji: '天机' },
  '己': { lu: '武曲', quan: '贪狼', ke: '天梁', ji: '文曲' },
  '庚': { lu: '太阳', quan: '武曲', ke: '太阴', ji: '天同' },
  '辛': { lu: '巨门', quan: '太阳', ke: '文曲', ji: '文昌' },
  '壬': { lu: '天梁', quan: '紫微', ke: '左辅', ji: '武曲' },
  '癸': { lu: '破军', quan: '巨门', ke: '太阴', ji: '贪狼' },
};

function getHourZhi(hour) { return Math.floor((hour + 1) / 2) % 12; }

function getMingGong(lunarMonth, hourZhi) {
  return ((2 + lunarMonth - 1 - hourZhi) % 12 + 12) % 12;
}

function getShenGong(lunarMonth, hourZhi) {
  return ((2 + lunarMonth - 1 + hourZhi) % 12 + 12) % 12;
}

function getGongGan(yearGanIndex, gongZhiIndex) {
  const monthGanBase = ((yearGanIndex % 5) * 2 + 2) % 10;
  const baziMonth = gongZhiIndex >= 2 ? gongZhiIndex - 1 : (gongZhiIndex === 0 ? 11 : 12);
  return (monthGanBase + baziMonth - 1) % 10;
}

function getWuXingJu(gongGanIndex, gongZhiIndex) {
  const n = ((gongGanIndex * 6 - gongZhiIndex * 5) % 60 + 60) % 60;
  const nayinIdx = Math.floor(n / 2);
  const wx = NAYIN_WUXING[nayinIdx];
  return { wuxing: wx, ju: WUXING_JU[wx] };
}

function getZiweiPos(day, ju) {
  const steps = Math.ceil(day / ju) - 1;
  return ((2 - steps) % 12 + 12) % 12;
}

function getTianfuPos(ziweiPos) {
  return (4 - ziweiPos + 12) % 12;
}

function getZiweiStars(ziweiPos) {
  return ZIWEI_XI.map(s => ({
    name: s.name,
    gong: ((ziweiPos - s.offset) % 12 + 12) % 12,
  }));
}

function getTianfuStars(tianfuPos) {
  return TIANFU_XI.map(s => ({
    name: s.name,
    gong: (tianfuPos + s.offset) % 12,
  }));
}

function getFuStars(yearGanIndex, hourZhi) {
  const stars = [];
  const wenchangGong = (10 - yearGanIndex + 12) % 12;
  stars.push({ name: '文昌', gong: wenchangGong });
  const wenquGong = (4 + yearGanIndex) % 12;
  stars.push({ name: '文曲', gong: wenquGong });
  const zuofuGong = (4 + (yearGanIndex + 1) % 10) % 12;
  stars.push({ name: '左辅', gong: zuofuGong });
  const youbiGong = (10 - ((yearGanIndex + 1) % 10) + 12) % 12;
  stars.push({ name: '右弼', gong: youbiGong });
  const lucunGong = (2 + yearGanIndex) % 12;
  stars.push({ name: '禄存', gong: lucunGong });
  const qingyangGong = (lucunGong + 1) % 12;
  stars.push({ name: '擎羊', gong: qingyangGong });
  const tuoluoGong = (lucunGong - 1 + 12) % 12;
  stars.push({ name: '陀罗', gong: tuoluoGong });
  const tianmaGong = (2 + (hourZhi % 12)) % 12;
  stars.push({ name: '天马', gong: tianmaGong });
  return stars;
}

function getDaXian(mingGong, ju, gender, solarYear, yearGanIndex) {
  const isYangYear = yearGanIndex % 2 === 0;
  const isMale = gender === '男';
  const forward = (isYangYear && isMale) || (!isYangYear && !isMale);
  const list = [];
  for (let i = 0; i < 12; i++) {
    const step = forward ? i : -i;
    const gongIdx = ((mingGong + step) % 12 + 12) % 12;
    const startAge = ju + i * 10;
    if (startAge > 120) break;
    list.push({
      gongIdx,
      gongName: GONG_NAMES[i],
      gongZhi: DI_ZHI[gongIdx],
      startAge,
      endAge: startAge + 9,
      startYear: solarYear + startAge,
      endYear: solarYear + startAge + 9,
    });
  }
  return list;
}

function solarToLunar(year, month, day) {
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
  function lYearDays(y) { let sum = 348; for (let i = 0x8000; i > 0x8; i >>= 1) sum += (lunarInfo[y - 1900] & i) ? 1 : 0; return sum + (lunarInfo[y - 1900] & 0xf ? ((lunarInfo[y - 1900] & 0x10000) ? 30 : 29) : 0); }
  function leapMonth(y) { return lunarInfo[y - 1900] & 0xf; }
  function leapDays(y) { if (leapMonth(y)) return (lunarInfo[y - 1900] & 0x10000) ? 30 : 29; return 0; }
  function monthDays(y, m) { return (lunarInfo[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
  const baseDate = new Date(1900, 0, 31);
  const objDate = new Date(year, month - 1, day);
  let offset = Math.floor((objDate - baseDate) / 86400000);
  let lYear, lMonth, lDay, isLeap = false;
  for (lYear = 1900; lYear < 2101 && offset > 0; lYear++) offset -= lYearDays(lYear);
  if (offset < 0) { offset += lYearDays(--lYear); }
  let leap = leapMonth(lYear);
  for (lMonth = 1; lMonth < 13 && offset > 0; lMonth++) {
    if (leap > 0 && lMonth === (leap + 1) && !isLeap) { --lMonth; isLeap = true; offset -= leapDays(lYear); }
    else { offset -= monthDays(lYear, lMonth); }
    if (isLeap && lMonth === (leap + 1)) isLeap = false;
  }
  if (offset === 0 && leap > 0 && lMonth === leap + 1) { if (isLeap) { isLeap = false; } else { isLeap = true; --lMonth; } }
  if (offset < 0) { offset += monthDays(lYear, --lMonth); }
  lDay = offset + 1;
  return { year: lYear, month: lMonth, day: lDay, isLeap };
}

function lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap = false) {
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
  function lYearDays(y) { let sum = 348; for (let i = 0x8000; i > 0x8; i >>= 1) sum += (lunarInfo[y - 1900] & i) ? 1 : 0; return sum + (lunarInfo[y - 1900] & 0xf ? ((lunarInfo[y - 1900] & 0x10000) ? 30 : 29) : 0); }
  function leapMonth(y) { return lunarInfo[y - 1900] & 0xf; }
  function leapDays(y) { if (leapMonth(y)) return (lunarInfo[y - 1900] & 0x10000) ? 30 : 29; return 0; }
  function monthDays(y, m) { return (lunarInfo[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
  const baseTime = Date.UTC(1900, 0, 31);
  let offset = 0;
  for (let y = 1900; y < lunarYear; y++) offset += lYearDays(y);
  const leap = leapMonth(lunarYear);
  for (let m = 1; m < lunarMonth; m++) {
    offset += monthDays(lunarYear, m);
    if (m === leap) offset += leapDays(lunarYear);
  }
  if (isLeap && lunarMonth === leap) offset += monthDays(lunarYear, lunarMonth);
  else if (leap > 0 && lunarMonth > leap && !isLeap) offset += leapDays(lunarYear);
  offset += lunarDay - 1;
  const solarDate = new Date(baseTime + offset * 86400000);
  return { year: solarDate.getUTCFullYear(), month: solarDate.getUTCMonth() + 1, day: solarDate.getUTCDate() };
}

function calculateTrueSolarTime(year, month, day, hour, minute, longitude) {
  const dayOfYear = Math.floor((new Date(year, month - 1, day) - new Date(year, 0, 0)) / 86400000);
  const B = 2 * Math.PI * (dayOfYear - 81) / 365;
  const Et = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const timeDiff = Et / 60 + (120 - longitude) / 15;
  const trueHourDecimal = hour + minute / 60 - timeDiff;
  return Math.floor(trueHourDecimal);
}

function buildInterpretation(mingGongStars, gongInfo, gender) {
  const mainStar = mingGongStars.find(s => ZIWEI_XI.concat(TIANFU_XI).some(x => x.name === s.name));
  const starName = mainStar ? mainStar.name : '无主星';

  const starDesc = {
    '紫微': '命宫紫微，为人有领导力，气度不凡，喜欢掌控全局，有管理才能。',
    '天机': '命宫天机，聪明善变，思维敏捷，善于策划，适合参谋智囊类工作。',
    '太阳': '命宫太阳，热情大方，光明磊落，乐于助人，有博爱精神。',
    '武曲': '命宫武曲，刚毅果决，重视财务，有商业头脑，执行力强。',
    '天同': '命宫天同，温和乐观，享受生活，人缘好，但也容易安于现状。',
    '廉贞': '命宫廉贞，能文能武，交际广泛，有事业心但也多波折。',
    '天府': '命宫天府，稳重宽厚，有容人之量，善于理财，注重生活品质。',
    '太阴': '命宫太阴，心思细腻，感性丰富，有艺术天赋，注重精神生活。',
    '贪狼': '命宫贪狼，多才多艺，欲望较强，桃花旺盛，适合文艺、演艺方面。',
    '巨门': '命宫巨门，口才出众，善于分析，但也容易口舌是非，适合法律、研究。',
    '天相': '命宫天相，为人正直，有协调能力，适合辅佐、管理类工作。',
    '天梁': '命宫天梁，有长者风范，正直公正，适合教育、医疗、公益。',
    '七杀': '命宫七杀，性格刚烈，有魄力，勇于冒险，适合开创性事业。',
    '破军': '命宫破军，变动力强，不墨守成规，适合创新、开拓性工作。',
    '无主星': '命宫无主星，性格多变，需看对宫星曜影响，人生较为灵活。',
  };

  const careerDesc = {
    '紫微': '适合管理层、政府机关、企业高管。',
    '天机': '适合策划、咨询、IT技术、教育事业。',
    '太阳': '适合传媒、公益、服务行业、政治。',
    '武曲': '适合金融、财务、技术工程、企业管理。',
    '天同': '适合服务、休闲、艺术、教育事业。',
    '廉贞': '适合公关、营销、政界、法律服务。',
    '天府': '适合金融、管理、服务业、餐饮业。',
    '太阴': '适合文艺、设计、房地产、服务业。',
    '贪狼': '适合演艺、文艺、外交、销售。',
    '巨门': '适合法律、学术研究、传媒、评论。',
    '天相': '适合行政管理、人事、秘书、助理。',
    '天梁': '适合教育、医疗、法律、公益事业。',
    '七杀': '适合军警、创业、技术、运动领域。',
    '破军': '适合创业、研发、开拓性工作。',
    '无主星': '发展方向灵活，宜参考大限走向。',
  };

  return {
    personality: starDesc[starName] || '命宫星曜组合独特，性格多面。',
    career: careerDesc[starName] || '事业方向宜根据大限走势决定。',
    summary: `命宫${starName}坐守，五行${gongInfo.wuxing}${gongInfo.ju}局。${starDesc[starName] || ''}一生运势随大限流转，宜顺势而为，把握机遇。`,
  };
}

exports.ziweiCalculate = async (req, res) => {
  try {
    await assertQuota(req.user, 'chart');
    const { birthType = 'solar', year, month, day, hour = 12, minute = 0, longitude = 120, latitude = 30, region = '', name = '', gender = '男' } = req.body;
    if (!year || !month || !day) return res.json({ code: 400, msg: '请填写完整的出生日期' });

    let solarYear, solarMonth, solarDay;
    let lunarYear, lunarMonth, lunarDay;

    if (birthType === 'solar') {
      solarYear = parseInt(year); solarMonth = parseInt(month); solarDay = parseInt(day);
      const lunar = solarToLunar(solarYear, solarMonth, solarDay);
      lunarYear = lunar.year; lunarMonth = lunar.month; lunarDay = lunar.day;
    } else {
      lunarYear = parseInt(year); lunarMonth = parseInt(month); lunarDay = parseInt(day);
      const solar = lunarToSolar(lunarYear, lunarMonth, lunarDay, req.body.isLeapMonth === true || req.body.isLeapMonth === 1);
      solarYear = solar.year; solarMonth = solar.month; solarDay = solar.day;
    }

    const adjHour = calculateTrueSolarTime(solarYear, solarMonth, solarDay, parseInt(hour), parseInt(minute), parseFloat(longitude));
    const hourZhi = getHourZhi(adjHour);

    const yearGZ = { ganIndex: (solarYear - 4) % 10, zhiIndex: (solarYear - 4) % 12 };
    const mingGong = getMingGong(lunarMonth, hourZhi);
    const shenGong = getShenGong(lunarMonth, hourZhi);

    const mingGanIdx = getGongGan(yearGZ.ganIndex, mingGong);
    const { wuxing: wx, ju } = getWuXingJu(mingGanIdx, mingGong);

    const ziweiPos = getZiweiPos(lunarDay, ju);
    const tianfuPos = getTianfuPos(ziweiPos);

    const ziweiStars = getZiweiStars(ziweiPos);
    const tianfuStars = getTianfuStars(tianfuPos);
    const fuStars = getFuStars(yearGZ.ganIndex, hourZhi);

    const allStars = [...ziweiStars, ...tianfuStars, ...fuStars];
    const yearGan = TIAN_GAN[yearGZ.ganIndex];
    const sihua = SI_HUA[yearGan];

    const sihuaMap = {};
    Object.entries(sihua).forEach(([type, starName]) => {
      const star = allStars.find(s => s.name === starName);
      if (star) sihuaMap[star.name] = type;
    });

    const gongData = [];
    for (let i = 0; i < 12; i++) {
      const gongZhi = ((mingGong - i) % 12 + 12) % 12;
      const gongGanIdx = getGongGan(yearGZ.ganIndex, gongZhi);
      const gongGan = TIAN_GAN[gongGanIdx];
      const starsInGong = allStars.filter(s => s.gong === gongZhi);
      const starList = starsInGong.map(s => ({
        name: s.name,
        hua: sihuaMap[s.name] || null,
        type: ZIWEI_XI.some(x => x.name === s.name) ? 'ziwei' : TIANFU_XI.some(x => x.name === s.name) ? 'tianfu' : 'fu',
      }));

      gongData.push({
        gongIndex: i,
        gongName: GONG_NAMES[i],
        gongZhi: DI_ZHI[gongZhi],
        gongZhiIdx: gongZhi,
        gongGan,
        ganZhi: gongGan + DI_ZHI[gongZhi],
        isMingGong: gongZhi === mingGong,
        isShenGong: gongZhi === shenGong,
        stars: starList,
      });
    }

    const daxian = getDaXian(mingGong, ju, gender, solarYear, yearGZ.ganIndex);
    const mingGongStars = gongData[0].stars;
    const interpretation = buildInterpretation(mingGongStars, { wuxing: wx, ju }, gender);

    const mainStar = mingGongStars.find(s => ZIWEI_XI.concat(TIANFU_XI).some(x => x.name === s.name));
    const mainStarName = mainStar ? mainStar.name : '无主星';

    const result = {
      name, gender,
      solar: { year: solarYear, month: solarMonth, day: solarDay, hour: parseInt(hour), minute: parseInt(minute) },
      lunar: { year: lunarYear, month: lunarMonth, day: lunarDay },
      trueSolarHour: adjHour,
      hourZhi: DI_ZHI[hourZhi],
      yearGanZhi: yearGan + DI_ZHI[yearGZ.zhiIndex],
      mingGong: { zhi: DI_ZHI[mingGong], zhiIdx: mingGong, name: '命宫' },
      shenGong: { zhi: DI_ZHI[shenGong], zhiIdx: shenGong, name: '身宫' },
      wuxingJu: { wuxing: wx, ju, label: `${wx}${ju}局` },
      ziweiPos: DI_ZHI[ziweiPos],
      tianfuPos: DI_ZHI[tianfuPos],
      gongData,
      sihua,
      daxian,
      interpretation,
      region, longitude, latitude,
    };

    // 保存历史记录
    let historyId = null;
    try {
      const history = await db.ZiweiHistory.create({
        user_id: req.user.id,
        name: name || null,
        gender,
        birth_type: birthType,
        birth_year: parseInt(year),
        birth_month: parseInt(month),
        birth_day: parseInt(day),
        birth_hour: parseInt(hour),
        birth_minute: parseInt(minute),
        longitude: parseFloat(longitude),
        latitude: parseFloat(latitude),
        region: region || null,
        year_ganzhi: result.yearGanZhi,
        ming_gong: result.mingGong.zhi,
        shen_gong: result.shenGong.zhi,
        wuxing_ju: result.wuxingJu.label,
        main_star: mainStarName,
        gong_data: JSON.stringify(gongData),
        daxian: JSON.stringify(daxian),
        sihua: JSON.stringify(sihua),
        interpretation: JSON.stringify(interpretation),
      });
      historyId = history.id;
    } catch (saveErr) {
      console.error('紫微历史保存失败:', saveErr.message);
    }

    result.historyId = historyId;

    await recordUsage(req, 'chart', `紫微排盘: ${name || '匿名'}`);
    await log('xuanxue', `紫微斗数计算: ${name || '匿名'}, ${year}/${month}/${day}`, { req });

    res.json({ code: 200, data: result });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: '计算失败: ' + e.message });
  }
};

// --- 历史记录 CRUD ---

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
    gongData: session.gongData && typeof session.gongData === 'object' ? session.gongData : {},
    daxian: Array.isArray(session.daxian) ? session.daxian : [],
    sihua: session.sihua && typeof session.sihua === 'object' ? session.sihua : {},
    interpretation: session.interpretation && typeof session.interpretation === 'object' ? session.interpretation : {},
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

exports.getZiweiHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const where = { deleted_at: null };
    if (req.user) where.user_id = req.user.id;
    const { count, rows } = await db.ZiweiHistory.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      offset: (parseInt(page) - 1) * parseInt(pageSize),
      limit: parseInt(pageSize),
    });
    const list = rows.map(r => {
      const session = parseAiSession(r.ai_session);
      const userMessages = session?.displayMessages?.filter(item => item.role === 'user') || [];
      const assistantMessages = session?.displayMessages?.filter(item => item.role === 'assistant') || [];
      return {
        id: r.id,
        name: r.name,
        gender: r.gender,
        birthDate: `${r.birth_year}-${String(r.birth_month).padStart(2, '0')}-${String(r.birth_day).padStart(2, '0')}`,
        yearGanzhi: r.year_ganzhi,
        mingGong: r.ming_gong,
        mainStar: r.main_star,
        wuxingJu: r.wuxing_ju,
        createdAt: r.created_at,
        latestQuestion: userMessages.slice(-1)[0]?.content || '',
        latestAnswer: assistantMessages.slice(-1)[0]?.content || '',
        messageCount: session?.displayMessages?.length || 0,
      };
    });
    res.json({ code: 200, data: { list, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

exports.getZiweiHistoryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.ZiweiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });

    const gongData = parseAiSession(history.gong_data) || [];
    const daxian = parseAiSession(history.daxian) || [];
    const sihua = parseAiSession(history.sihua) || {};
    const interpretation = parseAiSession(history.interpretation) || {};
    const isLunarBirth = history.birth_type === 'lunar';
    const solarBirth = isLunarBirth
      ? lunarToSolar(history.birth_year, history.birth_month, history.birth_day, false)
      : { year: history.birth_year, month: history.birth_month, day: history.birth_day };
    const lunarBirth = isLunarBirth
      ? { year: history.birth_year, month: history.birth_month, day: history.birth_day, isLeap: false }
      : solarToLunar(history.birth_year, history.birth_month, history.birth_day);

    res.json({
      code: 200,
      data: {
        id: history.id,
        name: history.name,
        gender: history.gender,
        birthType: history.birth_type,
        birth: {
          year: history.birth_year,
          month: history.birth_month,
          day: history.birth_day,
          hour: history.birth_hour,
          minute: history.birth_minute,
        },
        solar: {
          year: solarBirth.year,
          month: solarBirth.month,
          day: solarBirth.day,
          hour: history.birth_hour,
          minute: history.birth_minute,
        },
        lunar: lunarBirth,
        longitude: history.longitude,
        latitude: history.latitude,
        region: history.region,
        yearGanzhi: history.year_ganzhi,
        mingGong: { zhi: history.ming_gong, name: '命宫' },
        shenGong: { zhi: history.shen_gong, name: '身宫' },
        wuxingJu: { label: history.wuxing_ju },
        mainStar: history.main_star,
        gongData,
        daxian,
        sihua,
        interpretation,
        aiSession: parseAiSession(history.ai_session),
        createdAt: history.created_at,
      },
    });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

exports.saveZiweiSession = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.ZiweiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    const session = normalizeAiSession(req.body?.session);
    if (!session) return res.json({ code: 400, msg: '会话数据无效' });
    await history.update({ ai_session: JSON.stringify(session) });
    res.json({ code: 200, msg: '保存成功' });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};

exports.deleteZiweiHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await db.ZiweiHistory.findOne({
      where: { id, user_id: req.user.id, deleted_at: null },
    });
    if (!history) return res.json({ code: 404, msg: '记录不存在' });
    await history.update({ deleted_at: new Date() });
    await log('xuanxue', `删除紫微记录ID:${id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    console.error(e);
    res.json({ code: 500, msg: e.message });
  }
};
