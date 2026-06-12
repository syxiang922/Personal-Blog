function heavenlyStem(year) {
  const stems = ['庚', '辛', '壬', '癸', '甲', '乙', '丙', '丁', '戊', '己'];
  return stems[year % 10];
}

function earthlyBranch(year) {
  const branches = ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'];
  return branches[year % 12];
}

function chineseZodiac(year) {
  const animals = ['猴', '鸡', '狗', '猪', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊'];
  return animals[year % 12];
}

function lunarDate(date) {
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

  function leapDays(y) {
    if (leapMonth(y)) return (lunarInfo[y - 1900] & 0x10000) ? 30 : 29;
    return 0;
  }

  function monthDays(y, m) { return (lunarInfo[y - 1900] & (0x10000 >> m)) ? 30 : 29; }

  const baseDate = new Date(1900, 0, 31);
  const objDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let offset = Math.floor((objDate - baseDate) / 86400000);

  let lunarYear, lunarMonth, lunarDay, isLeap = false;

  for (lunarYear = 1900; lunarYear < 2101 && offset > 0; lunarYear++) {
    let daysInYear = lYearDays(lunarYear);
    offset -= daysInYear;
  }
  if (offset < 0) { offset += lYearDays(--lunarYear); }

  let leap = leapMonth(lunarYear);
  for (lunarMonth = 1; lunarMonth < 13 && offset > 0; lunarMonth++) {
    if (leap > 0 && lunarMonth === (leap + 1) && !isLeap) {
      --lunarMonth; isLeap = true; let temp = leapDays(lunarYear); offset -= temp;
    } else { let temp = monthDays(lunarYear, lunarMonth); offset -= temp; }
    if (isLeap && lunarMonth === (leap + 1)) isLeap = false;
  }
  if (offset === 0 && leap > 0 && lunarMonth === leap + 1) {
    if (isLeap) { isLeap = false; } else { isLeap = true; --lunarMonth; }
  }
  if (offset < 0) { offset += monthDays(lunarYear, --lunarMonth); }
  lunarDay = offset + 1;

  const monthNames = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  const dayNames = [
    '初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
    '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
    '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'
  ];

  return {
    year: lunarYear, month: lunarMonth, day: lunarDay, isLeap,
    monthStr: monthNames[lunarMonth - 1] + '月',
    dayStr: dayNames[lunarDay - 1],
    fullStr: (isLeap ? '闰' : '') + monthNames[lunarMonth - 1] + '月' + dayNames[lunarDay - 1],
  };
}

const holidays = {
  '1-1': { name: '元旦', type: '公历节日' },
  '2-14': { name: '情人节', type: '公历节日' },
  '3-8': { name: '妇女节', type: '公历节日' },
  '3-12': { name: '植树节', type: '公历节日' },
  '4-1': { name: '愚人节', type: '公历节日' },
  '5-1': { name: '劳动节', type: '公历节日' },
  '5-4': { name: '青年节', type: '公历节日' },
  '6-1': { name: '儿童节', type: '公历节日' },
  '7-1': { name: '建党节', type: '公历节日' },
  '8-1': { name: '建军节', type: '公历节日' },
  '9-10': { name: '教师节', type: '公历节日' },
  '10-1': { name: '国庆节', type: '公历节日' },
  '12-24': { name: '平安夜', type: '公历节日' },
  '12-25': { name: '圣诞节', type: '公历节日' },
};

const lunarHolidays = {
  '1-1': { name: '春节', type: '农历节日' },
  '1-15': { name: '元宵节', type: '农历节日' },
  '2-2': { name: '龙抬头', type: '农历节日' },
  '5-5': { name: '端午节', type: '农历节日' },
  '7-7': { name: '七夕节', type: '农历节日' },
  '7-15': { name: '中元节', type: '农历节日' },
  '8-15': { name: '中秋节', type: '农历节日' },
  '9-9': { name: '重阳节', type: '农历节日' },
  '12-30': { name: '除夕', type: '农历节日' },
  '12-8': { name: '腊八节', type: '农历节日' },
  '12-23': { name: '小年', type: '农历节日' },
};

function solarTerm(date) {
  const sTermInfo = [
    0,21208,42467,63836,85337,107014,128867,150921,173149,195551,218072,240693,
    263343,285989,308563,331033,353350,375494,397447,419210,440795,462224,483532,504758,
  ];
  const solarTermNames = [
    '小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨',
    '立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑',
    '白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至',
  ];
  const year = date.getFullYear();
  const result = [];
  for (let i = 0; i < 24; i++) {
    const termDate = new Date(year, 0, 1);
    termDate.setTime(termDate.getTime() + sTermInfo[i] * 60000);
    const month = termDate.getMonth() + 1;
    const day = termDate.getDate();
    if (date.getMonth() + 1 === month && date.getDate() === day) {
      result.push(solarTermNames[i]);
    }
  }
  return result;
}

const weekDays = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];

exports.getCalendar = (req, res) => {
  try {
    const { year, month, day } = req.query;
    const now = new Date();
    const y = year ? +year : now.getFullYear();
    const m = month ? +month : now.getMonth() + 1;
    const d = day ? +day : now.getDate();

    const date = new Date(y, m - 1, d);
    if (isNaN(date.getTime())) return res.json({ code: 400, msg: '日期无效' });

    const lunar = lunarDate(date);
    const stem = heavenlyStem(y);
    const branch = earthlyBranch(y);
    const zodiac = chineseZodiac(y);

    const solarHoliday = holidays[`${m}-${d}`];
    const lunarHoliday = lunarHolidays[`${lunar.month}-${lunar.day}`];
    const terms = solarTerm(date);
    const festival = [];
    if (solarHoliday) festival.push(solarHoliday);
    if (lunarHoliday) festival.push(lunarHoliday);
    terms.forEach(t => festival.push({ name: t, type: '节气' }));

    const result = {
      code: 200,
      data: {
        ganzhi: {
          year: stem + branch + '年',
          stem, branch,
          zodiac: zodiac + '年',
          ganzhi_year: stem + branch,
        },
        date: {
          year: y, month: m, day: d,
          weekDay: weekDays[date.getDay()],
          dateStr: `${y}年${m}月${d}日`,
          isLeapYear: (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0,
          dayOfYear: Math.floor((date - new Date(y, 0, 0)) / 86400000),
          daysInMonth: new Date(y, m, 0).getDate(),
        },
        lunar: {
          year: lunar.year, month: lunar.month, day: lunar.day,
          monthStr: lunar.monthStr, dayStr: lunar.dayStr,
          fullStr: lunar.fullStr, isLeap: lunar.isLeap,
        },
        holidays: festival,
      },
    };
    res.json(result);
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
