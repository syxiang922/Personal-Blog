/**
 * 真太阳时计算服务
 *
 * 真太阳时 = 北京时间 + 经度修正 + 均时差
 *
 * 经度修正：(当地经度 - 120) × 4 分钟/度
 * 均时差：Spencer 公式（误差 < 30 秒）
 */

const cityData = require('../data/city-coordinates.json');

/**
 * 计算真太阳时
 * @param {number} year
 * @param {number} month
 * @param {number} day
 * @param {number} hour - 北京时间小时
 * @param {number} minute - 北京时间分钟
 * @param {number} longitude - 东经度数
 * @returns {{ trueHour: number, trueMinute: number, diffMinutes: number, originalShichen: string, adjustedShichen: string, shichenChanged: boolean }}
 */
function calculateTrueSolarTime(year, month, day, hour, minute, longitude) {
  // 计算一年中的第几天
  const start = new Date(year, 0, 0);
  const end = new Date(year, month - 1, day);
  const dayOfYear = Math.floor((end - start) / 86400000);

  // Spencer 均时差公式（单位：分钟）
  const B = 2 * Math.PI * (dayOfYear - 81) / 365;
  const Et = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // 经度修正（分钟）
  const lngCorrection = (longitude - 120) * 4;

  // 总修正（分钟）
  const diffMinutes = lngCorrection + Et;

  // 修正后的时间
  const totalMinutes = hour * 60 + minute + diffMinutes;
  const trueHour = Math.floor(totalMinutes / 60);
  const trueMinute = Math.round(totalMinutes % 60);

  // 时辰判断
  const originalShichen = getShichenByHour(hour);
  const adjustedShichen = getShichenByHour(trueHour);
  const shichenChanged = originalShichen !== adjustedShichen;

  return { trueHour, trueMinute, diffMinutes: Math.round(diffMinutes * 10) / 10, originalShichen, adjustedShichen, shichenChanged };
}

/**
 * 根据小时获取时辰名
 */
function getShichenByHour(h) {
  const normalizedH = ((h % 24) + 24) % 24;
  const shichenMap = [
    [23, 1, '子'], [1, 3, '丑'], [3, 5, '寅'], [5, 7, '卯'],
    [7, 9, '辰'], [9, 11, '巳'], [11, 13, '午'], [13, 15, '未'],
    [15, 17, '申'], [17, 19, '酉'], [19, 21, '戌'], [21, 23, '亥'],
  ];
  for (const [start, end, name] of shichenMap) {
    // 子时跨日特殊处理：23:00-00:59
    if (start > end) {
      if (normalizedH >= start || normalizedH < end) return name;
    } else {
      if (normalizedH >= start && normalizedH < end) return name;
    }
  }
  return '子';
}

/**
 * 搜索城市
 * @param {string} keyword - 搜索关键词
 * @param {number} limit - 返回数量
 * @returns {Array<{ province: string, city: string, lat: number, lng: number, label: string }>}
 */
function searchCities(keyword, limit = 20) {
  if (!keyword || !keyword.trim()) {
    // 无关键词时返回热门城市
    const hotCityNames = ['北京', '上海', '广州', '深圳', '成都', '武汉', '杭州', '南京', '重庆', '西安', '长沙', '天津', '苏州', '郑州', '东莞', '沈阳', '青岛', '合肥', '佛山', '昆明'];
    return cityData
      .filter(c => hotCityNames.includes(c.city))
      .map(c => ({ ...c, label: `${c.province} · ${c.city}` }));
  }

  const kw = keyword.trim().toLowerCase();
  const results = cityData.filter(c =>
    c.city.toLowerCase().includes(kw) ||
    c.province.toLowerCase().includes(kw)
  );

  return results
    .slice(0, limit)
    .map(c => ({ ...c, label: `${c.province} · ${c.city}` }));
}

/**
 * 按省份分组获取城市
 * @param {string} province - 省份名（可选，不传则返回全部省份列表）
 * @returns {Array}
 */
function getCitiesByProvince(province) {
  if (!province) {
    // 返回所有省份
    const provinces = [...new Set(cityData.map(c => c.province))];
    return provinces.map(p => ({
      province: p,
      cities: cityData.filter(c => c.province === p).map(c => ({ ...c, label: c.city })),
    }));
  }
  return cityData
    .filter(c => c.province === province)
    .map(c => ({ ...c, label: c.city }));
}

/**
 * 获取所有省份列表
 */
function getProvinces() {
  return [...new Set(cityData.map(c => c.province))];
}

module.exports = {
  calculateTrueSolarTime,
  searchCities,
  getCitiesByProvince,
  getProvinces,
};
