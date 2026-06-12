const { log } = require('./logService');
const { assertQuota, recordUsage } = require('./xuanxueQuotaService');
const { callInternalContextChat } = require('./internalAiService');

const TRIGRAMS = [
  { index: 1, name: '乾', symbol: '☰', element: '金', nature: '天', lines: [1, 1, 1] },
  { index: 2, name: '兑', symbol: '☱', element: '金', nature: '泽', lines: [1, 1, 0] },
  { index: 3, name: '离', symbol: '☲', element: '火', nature: '火', lines: [1, 0, 1] },
  { index: 4, name: '震', symbol: '☳', element: '木', nature: '雷', lines: [1, 0, 0] },
  { index: 5, name: '巽', symbol: '☴', element: '木', nature: '风', lines: [0, 1, 1] },
  { index: 6, name: '坎', symbol: '☵', element: '水', nature: '水', lines: [0, 1, 0] },
  { index: 7, name: '艮', symbol: '☶', element: '土', nature: '山', lines: [0, 0, 1] },
  { index: 8, name: '坤', symbol: '☷', element: '土', nature: '地', lines: [0, 0, 0] },
];

const TRIGRAM_BY_INDEX = new Map(TRIGRAMS.map(item => [item.index, item]));
const TRIGRAM_BY_LINES = new Map(TRIGRAMS.map(item => [item.lines.join(''), item]));
const LINE_LABELS = ['初', '二', '三', '四', '五', '上'];

const HEXAGRAM_NAMES = {
  '乾-乾': '乾为天', '乾-兑': '天泽履', '乾-离': '天火同人', '乾-震': '天雷无妄', '乾-巽': '天风姤', '乾-坎': '天水讼', '乾-艮': '天山遁', '乾-坤': '天地否',
  '兑-乾': '泽天夬', '兑-兑': '兑为泽', '兑-离': '泽火革', '兑-震': '泽雷随', '兑-巽': '泽风大过', '兑-坎': '泽水困', '兑-艮': '泽山咸', '兑-坤': '泽地萃',
  '离-乾': '火天大有', '离-兑': '火泽睽', '离-离': '离为火', '离-震': '火雷噬嗑', '离-巽': '火风鼎', '离-坎': '火水未济', '离-艮': '火山旅', '离-坤': '火地晋',
  '震-乾': '雷天大壮', '震-兑': '雷泽归妹', '震-离': '雷火丰', '震-震': '震为雷', '震-巽': '雷风恒', '震-坎': '雷水解', '震-艮': '雷山小过', '震-坤': '雷地豫',
  '巽-乾': '风天小畜', '巽-兑': '风泽中孚', '巽-离': '风火家人', '巽-震': '风雷益', '巽-巽': '巽为风', '巽-坎': '风水涣', '巽-艮': '风山渐', '巽-坤': '风地观',
  '坎-乾': '水天需', '坎-兑': '水泽节', '坎-离': '水火既济', '坎-震': '水雷屯', '坎-巽': '水风井', '坎-坎': '坎为水', '坎-艮': '水山蹇', '坎-坤': '水地比',
  '艮-乾': '山天大畜', '艮-兑': '山泽损', '艮-离': '山火贲', '艮-震': '山雷颐', '艮-巽': '山风蛊', '艮-坎': '山水蒙', '艮-艮': '艮为山', '艮-坤': '山地剥',
  '坤-乾': '地天泰', '坤-兑': '地泽临', '坤-离': '地火明夷', '坤-震': '地雷复', '坤-巽': '地风升', '坤-坎': '地水师', '坤-艮': '地山谦', '坤-坤': '坤为地',
};

function normalizeIndex(value, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  const result = num % max;
  return result === 0 ? max : (result < 0 ? result + max : result);
}

function buildQuestionSeed(question = '') {
  return Array.from(String(question || '')).reduce((sum, char, idx) => sum + (char.codePointAt(0) || 0) * (idx + 1), 0);
}

function getTrigramByIndex(index) {
  return TRIGRAM_BY_INDEX.get(normalizeIndex(index, 8));
}

function getTrigramByLines(lines = []) {
  return TRIGRAM_BY_LINES.get(lines.join('')) || TRIGRAMS[0];
}

function buildHexagram(lower, upper) {
  return {
    name: HEXAGRAM_NAMES[`${upper.name}-${lower.name}`] || `${upper.name}${lower.name}`,
    upper,
    lower,
    lines: [...lower.lines, ...upper.lines],
  };
}

function formatLine(bit, idx, moving = false) {
  const base = bit === 1 ? '━━━━━━━' : '━━ ━━';
  return `${LINE_LABELS[idx]}爻 ${base}${moving ? (bit === 1 ? ' ○' : ' ×') : ''}`;
}

function renderHexagram(hexagram, movingLines = []) {
  return hexagram.lines.map((bit, idx) => formatLine(bit, idx, movingLines.includes(idx + 1))).reverse().join('\n');
}

function buildMutualHexagram(lines) {
  return buildHexagram(getTrigramByLines(lines.slice(1, 4)), getTrigramByLines(lines.slice(2, 5)));
}

function toggleLine(lines, movingLine) {
  return lines.map((bit, idx) => (idx + 1 === movingLine ? (bit ? 0 : 1) : bit));
}

function buildHexagramFromLines(lines) {
  return buildHexagram(getTrigramByLines(lines.slice(0, 3)), getTrigramByLines(lines.slice(3, 6)));
}

function createSeededRandom(seed) {
  let current = Number(seed) || 1;
  return () => {
    current = (current * 1664525 + 1013904223) % 4294967296;
    return current / 4294967296;
  };
}

function getLineValue(rand) {
  const a = rand() < 0.5 ? 2 : 3;
  const b = rand() < 0.5 ? 2 : 3;
  const c = rand() < 0.5 ? 2 : 3;
  return a + b + c;
}

function formatLiuyaoLine(value, idx) {
  const bit = value === 7 || value === 9 ? 1 : 0;
  const moving = value === 6 || value === 9;
  return {
    index: idx + 1,
    label: `${LINE_LABELS[idx]}爻`,
    value,
    yinYang: bit ? '阳' : '阴',
    moving,
    text: formatLine(bit, idx, moving),
  };
}

async function requestInterpretation(contextType, prompt) {
  const result = await callInternalContextChat({
    contextType,
    messages: [{ role: 'user', content: prompt }],
    timeoutMs: 120000,
    temperature: 0.6,
  });
  return result.text || '';
}

exports.calculateMeihua = async (req, res) => {
  try {
    await assertQuota(req.user, 'chart');
    const { question = '', numbers = [], datetime = '' } = req.body || {};
    const trimmedQuestion = String(question || '').trim();
    if (!trimmedQuestion) return res.json({ code: 400, msg: '请输入要占问的问题' });

    const baseDate = datetime ? new Date(datetime) : new Date();
    const validDate = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
    const questionSeed = buildQuestionSeed(trimmedQuestion);
    const providedNumbers = Array.isArray(numbers) ? numbers.map(item => Number(item)).filter(Number.isFinite) : [];

    const upperSeed = providedNumbers[0] ?? (validDate.getMonth() + 1 + validDate.getDate() + validDate.getHours() + questionSeed);
    const lowerSeed = providedNumbers[1] ?? (validDate.getMinutes() + validDate.getSeconds() + trimmedQuestion.length + questionSeed);
    const movingSeed = providedNumbers[2] ?? (upperSeed + lowerSeed + validDate.getHours());
    const original = buildHexagram(getTrigramByIndex(lowerSeed), getTrigramByIndex(upperSeed));
    const movingLine = normalizeIndex(movingSeed, 6);
    const changed = buildHexagramFromLines(toggleLine(original.lines, movingLine));
    const mutual = buildMutualHexagram(original.lines);

    const payload = {
      question: trimmedQuestion,
      method: providedNumbers.length ? '数字起卦' : '时空起卦',
      generatedAt: validDate.toISOString(),
      seed: { upperSeed, lowerSeed, movingSeed },
      original,
      mutual,
      changed,
      movingLine,
      charts: {
        original: renderHexagram(original, [movingLine]),
        mutual: renderHexagram(mutual),
        changed: renderHexagram(changed),
      },
    };

    const analysis = await requestInterpretation('meihua', [
      '下面是系统已经完成的梅花易数起卦结果，请直接基于这些结果解读，不要重新起卦。',
      '请使用 Markdown 输出，至少包含：起卦摘要、卦象分析、动爻重点、结果判断、时间节奏、行动建议。',
      JSON.stringify(payload, null, 2),
    ].join('\n\n'));

    await recordUsage(req, 'chart', `梅花起卦: ${trimmedQuestion.slice(0, 40)}`);
    await log('xuanxue', `梅花易数起卦: ${trimmedQuestion.slice(0, 40)}`, { req, requestParams: { question: trimmedQuestion } });

    res.json({ code: 200, data: { ...payload, analysis } });
  } catch (error) {
    res.json({ code: error.statusCode || 500, msg: error.message });
  }
};

exports.calculateLiuyao = async (req, res) => {
  try {
    await assertQuota(req.user, 'chart');
    const { question = '', seed = '', datetime = '' } = req.body || {};
    const trimmedQuestion = String(question || '').trim();
    if (!trimmedQuestion) return res.json({ code: 400, msg: '请输入要占问的问题' });

    const baseDate = datetime ? new Date(datetime) : new Date();
    const validDate = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
    const composedSeed = Number(seed) || (buildQuestionSeed(trimmedQuestion) + Number(validDate.getTime().toString().slice(-8)));
    const rand = createSeededRandom(composedSeed);
    const values = Array.from({ length: 6 }, () => getLineValue(rand));
    const lineDetails = values.map((value, idx) => formatLiuyaoLine(value, idx));
    const originalLines = values.map(value => (value === 7 || value === 9 ? 1 : 0));
    const changedLines = values.map(value => (value === 6 ? 1 : value === 9 ? 0 : value === 7 ? 1 : 0));
    const movingLines = lineDetails.filter(item => item.moving).map(item => item.index);
    const original = buildHexagramFromLines(originalLines);
    const changed = buildHexagramFromLines(changedLines);
    const mutual = buildMutualHexagram(original.lines);

    const payload = {
      question: trimmedQuestion,
      method: '三钱起卦',
      generatedAt: validDate.toISOString(),
      seed: composedSeed,
      original,
      changed,
      mutual,
      movingLines,
      lines: lineDetails,
      charts: {
        original: lineDetails.map(item => item.text).reverse().join('\n'),
        changed: renderHexagram(changed),
        mutual: renderHexagram(mutual),
      },
    };

    const analysis = await requestInterpretation('liuyao', [
      '下面是系统已经完成的六爻起卦结果，请严格按这个卦象解读，不要重新摇卦。',
      '请使用 Markdown 输出，至少包含：卦象摘要、原卦与变卦关系、动爻重点、事情走向、应期判断、行动建议。',
      '如果缺少纳甲等扩展信息，请基于现有卦象做稳健判断，不要编造不存在的数据表。',
      JSON.stringify(payload, null, 2),
    ].join('\n\n'));

    await recordUsage(req, 'chart', `六爻起卦: ${trimmedQuestion.slice(0, 40)}`);
    await log('xuanxue', `六爻起卦: ${trimmedQuestion.slice(0, 40)}`, { req, requestParams: { question: trimmedQuestion } });

    res.json({ code: 200, data: { ...payload, analysis } });
  } catch (error) {
    res.json({ code: error.statusCode || 500, msg: error.message });
  }
};
