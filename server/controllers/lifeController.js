const db = require('../models');
const { drawTalents, refreshSingle, TALENT_EVENTS } = require('../services/lifeTalents');
const aiService = require('../services/aiService');
const { log } = require('../services/logService');

function sseInit(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
}

function sseSend(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}const MAX_DAILY_DRAWS = 30;

const WORLD_NAMES = {
  modern: '现代都市',
  xianxia: '凡人修仙',
  bazi: '八字世界',
};

const WORLD_ATTRS = {
  modern: { health: 0, wealth: 0, intelligence: 0, family: 0, appearance: 0 },
  xianxia: { health: 0, strength: 0, intelligence: 0, luck: 0 },
};

const WORLD_TOTAL_POINTS = {
  modern: 15,
  xianxia: 20,
};

const KEY_AGES = [0, 6, 12, 18, 25, 35, 50, 65, 75];

const PLAIN_EVENTS = {
  modern: [
    { age: [1, 2, 3], text: '学会了走路，在家里到处乱跑，摔了好几跤但乐此不疲。', attr: { health: 1 } },
    { age: [1, 2, 3], text: '夜里经常哭闹，爸妈轮流哄你，家里的黑眼圈越来越重。', attr: { family: -1 } },
    { age: [1, 2, 3], text: '第一次叫出"妈妈"，全家人高兴得不得了。', attr: { family: 1 } },
    { age: [2, 3, 4], text: '对家里的猫特别感兴趣，每天追着它满屋跑。', attr: { health: 1 } },
    { age: [2, 3, 4], text: '生了一场小感冒，在医院住了一周，打针哭得撕心裂肺。', attr: { health: -1 } },
    { age: [3, 4, 5], text: '上了幼儿园，第一天哭着不肯松手，后来却不愿回家了。', attr: {} },
    { age: [3, 4, 5], text: '在幼儿园交到了第一个好朋友，两个人形影不离。', attr: { family: 1 } },
    { age: [4, 5, 6], text: '学会了骑带辅助轮的小自行车，开心得满小区骑。', attr: { health: 1 } },
    { age: [4, 5, 6], text: '偷偷把爸爸的剃须泡沫挤了一地，被罚站了十分钟。', attr: {} },
    { age: [5, 6, 7], text: '第一次去动物园，看到长颈鹿兴奋得尖叫。', attr: {} },
    { age: [5, 6, 7], text: '开始对画画产生兴趣，家里的墙上到处是你的"杰作"。', attr: { intelligence: 1 } },
    { age: [6, 7, 8], text: '上小学了，背上新书包觉得自己是大人了。', attr: {} },
    { age: [6, 7, 8], text: '在班级里当上了小组长，第一次感受到被信任的责任感。', attr: { intelligence: 1 } },
    { age: [7, 8, 9], text: '和同学比谁跑得快，虽然没赢但发现自己很能跑。', attr: { health: 1 } },
    { age: [7, 8, 9], text: '考试得了双百，爸妈奖励了一顿麦当劳，开心了一整天。', attr: { intelligence: 1 } },
    { age: [8, 9, 10], text: '开始学游泳，呛了几次水后终于学会了蛙泳。', attr: { health: 1 } },
    { age: [8, 9, 10], text: '养了一只小仓鼠，每天放学第一件事就是去看它。', attr: {} },
    { age: [9, 10, 11], text: '在班级文艺汇演上表演了一个节目，台下掌声雷动。', attr: { appearance: 1 } },
    { age: [9, 10, 11], text: '迷上了看课外书，躲在被子底下打着手电筒看到半夜。', attr: { intelligence: 1 } },
    { age: [10, 11, 12], text: '参加了学校运动会，虽然没有获奖但跑完了全程。', attr: { health: 1 } },
    { age: [10, 11, 12], text: '跟爸妈学会了做简单的菜，第一次炒蛋炒饭虽然糊了但很有成就感。', attr: {} },
    { age: [11, 12, 13], text: '小学毕业了，和最好的朋友在校门口拍了张合影，约定初中还要联系。', attr: {} },
    { age: [13, 14, 15], text: '进入青春期，突然长高了一大截，鞋码半年换了两双。', attr: { health: 1 } },
    { age: [13, 14, 15], text: '开始有了自己的审美，偷偷攒零花钱买了一件自己选的衣服。', attr: { appearance: 1 } },
    { age: [14, 15, 16], text: '暗恋隔壁班的一个同学，上课的时候偷偷往那个方向看。', attr: {} },
    { age: [14, 15, 16], text: '在学校篮球赛中投进了关键一球，全班同学冲上来庆祝。', attr: { health: 1 } },
    { age: [16, 17, 18], text: '为了高考拼命刷题，每天只睡五六个小时，体重掉了十斤。', attr: { health: -1, intelligence: 1 } },
    { age: [16, 17, 18], text: '终于熬过了高考，和同学们在KTV唱了一整晚。', attr: {} },
    { age: [19, 20, 21], text: '大学第一年，被各种社团招新搞得眼花缭乱，报了三个。', attr: {} },
    { age: [19, 20, 21], text: '第一次做兼职，虽然累但拿到工资的那一刻特别有成就感。', attr: { wealth: 1 } },
    { age: [20, 21, 22], text: '在图书馆偶遇了一个志同道合的朋友，聊了一个下午。', attr: { intelligence: 1 } },
    { age: [23, 24, 25], text: '租了人生中第一间房子，虽然很小但终于有了自己的空间。', attr: { wealth: -1 } },
    { age: [23, 24, 25], text: '加班到深夜，在公司楼下便利店买了一碗关东煮，边吃边想人生。', attr: { health: -1 } },
    { age: [25, 26, 27], text: '开始学做饭，从只会煮泡面到能做三菜一汤，厨艺突飞猛进。', attr: { health: 1 } },
    { age: [26, 27, 28], text: '攒了一笔钱买了人生中第一辆车，虽然只是二手车但开着特别香。', attr: { wealth: -1 } },
    { age: [28, 30, 32], text: '和几个老朋友聚了一次餐，发现大家都在被催婚。', attr: {} },
    { age: [30, 32, 34], text: '开始注重养生，保温杯里泡枸杞，每天早起跑步。', attr: { health: 1 } },
    { age: [35, 36, 37], text: '体检报告出来了，有几项指标亮了红灯，开始注意饮食。', attr: { health: -1 } },
    { age: [40, 42, 44], text: '开始怀念年轻时候的日子，偶尔翻出老照片看看。', attr: {} },
    { age: [45, 48, 50], text: '头发开始变白了，但心态反而比年轻时更平和。', attr: {} },
    { age: [50, 55, 58], text: '学会了使用短视频平台，偶尔发发日常，竟然还有不少点赞。', attr: {} },
    { age: [60, 65, 68], text: '退休后每天早起打太极，身体反而比上班时还好。', attr: { health: 1 } },
    { age: [65, 70, 75], text: '和老伴一起去了趟旅行，看了日出日落，觉得人生很满足。', attr: { family: 1 } },
  ],
  xianxia: [
    { age: [1, 2, 3], text: '你展现出了异于常人的灵觉，偶尔能看到空气中漂浮的灵气光点。', attr: { intelligence: 1 } },
    { age: [2, 3, 4], text: '不小心触碰了后山的禁制，被一道灵光弹飞，却毫发无伤。', attr: { health: 1 } },
    { age: [3, 4, 5], text: '村里来了一位云游道士，摸了摸你的头说"骨骼清奇"。', attr: {} },
    { age: [4, 5, 6], text: '开始跟着村里的老药师辨认草药，记住了十几种常见灵药。', attr: { intelligence: 1 } },
    { age: [5, 6, 7], text: '在后山捡到一块奇怪的石头，握在手心感觉温热。', attr: {} },
    { age: [6, 7, 8], text: '第一次尝试打坐吐纳，竟然稀里糊涂进入了入定状态。', attr: { health: 1 } },
    { age: [7, 8, 9], text: '村里同龄的孩子开始修炼基础功法，你也不甘落后。', attr: {} },
    { age: [8, 9, 10], text: '在溪边练剑时不小心劈开了一块巨石，吓了自己一跳。', attr: { strength: 1 } },
    { age: [9, 10, 11], text: '被选入外门弟子，住进了山上的弟子寮房。', attr: {} },
    { age: [10, 11, 12], text: '第一次参加宗门小比，虽然第一轮就被淘汰，但学到了不少。', attr: {} },
    { age: [11, 12, 13], text: '在藏经阁发现了一本残破的功法，上面的文字似乎在发光。', attr: { intelligence: 1 } },
    { age: [12, 13, 14], text: '修炼突破了一个小境界，丹田中的灵力更加充沛了。', attr: { health: 1 } },
    { age: [13, 14, 15], text: '在炼丹房帮忙打下手，虽然只负责看火，但学会了不少丹道知识。', attr: { intelligence: 1 } },
    { age: [14, 15, 16], text: '宗门组织了一次历练，在密林中遇到了一头低阶妖兽，惊险逃脱。', attr: { strength: 1 } },
    { age: [15, 16, 17], text: '终于炼出了第一件自己的法器，虽然品质不高，但意义非凡。', attr: {} },
    { age: [18, 20, 22], text: '下山历练，在凡人城镇中见识了红尘百态。', attr: {} },
    { age: [20, 22, 24], text: '在一处遗迹中获得了机缘，修为大进。', attr: { strength: 1, intelligence: 1 } },
    { age: [25, 27, 29], text: '与其他门派的弟子切磋，胜多负少，名声渐起。', attr: { strength: 1 } },
    { age: [30, 32, 34], text: '闭关修炼了半年，出关时发现外面已经变了天。', attr: { health: 1 } },
    { age: [35, 37, 39], text: '收了第一个弟子，看着对方认真修炼的样子想起了年轻时的自己。', attr: {} },
    { age: [40, 42, 44], text: '在修炼中遇到了瓶颈，下山游历寻找突破契机。', attr: { intelligence: 1 } },
    { age: [50, 55, 58], text: '修为深厚，已经能御剑飞行，遨游天际。', attr: {} },
    { age: [60, 65, 68], text: '在宗门中的地位越来越高，被尊称为前辈。', attr: {} },
    { age: [70, 75, 80], text: '开始感悟天道法则，对天地之道有了更深的理解。', attr: { intelligence: 1 } },
  ],
  bazi: [
    { age: [1, 2, 3], text: '流年天干地支相生，这一年体质渐强，很少生病。', attr: { health: 1 } },
    { age: [1, 2, 3], text: '命中食神星动，你特别能吃，家里人都说这孩子好养活。', attr: { health: 1 } },
    { age: [2, 3, 4], text: '正官星照命，这一年开始懂规矩，爸妈说你突然变得乖巧了。', attr: {} },
    { age: [3, 4, 5], text: '印星发力，你展现出了超乎同龄人的聪慧，记忆力特别好。', attr: { intelligence: 1 } },
    { age: [4, 5, 6], text: '比劫星旺，你和邻居家的孩子成了形影不离的玩伴。', attr: {} },
    { age: [5, 6, 7], text: '文昌星入命宫，开始对文字和数字感兴趣，学东西很快。', attr: { intelligence: 1 } },
    { age: [6, 7, 8], text: '流年偏财星动，过年收到了比往年更多的压岁钱。', attr: { wealth: 1 } },
    { age: [7, 8, 9], text: '正印星当令，考试成绩名列前茅，老师频频表扬。', attr: { intelligence: 1 } },
    { age: [8, 9, 10], text: '伤官见官，这一年特别叛逆，和父母顶嘴的次数创了新高。', attr: { family: -1 } },
    { age: [9, 10, 11], text: '食神生财，你在学校的一次比赛中获得了奖励。', attr: { wealth: 1 } },
    { age: [10, 11, 12], text: '七杀被制，克服了一个长期困扰你的难题，信心大增。', attr: { intelligence: 1 } },
    { age: [12, 13, 14], text: '桃花星初现，你开始注意自己的外表，每天早上照镜子的时间变长了。', attr: { appearance: 1 } },
    { age: [14, 15, 16], text: '正官合身，遇到了一位对你影响深远的老师。', attr: { intelligence: 1 } },
    { age: [16, 17, 18], text: '大运交脱，十年一转运，这一年充满了变数和机遇。', attr: {} },
    { age: [19, 20, 21], text: '正财星旺，找到了一份不错的兼职，开始有了自己的收入。', attr: { wealth: 1 } },
    { age: [22, 24, 26], text: '偏官星透干，在工作中遇到了一个强有力的竞争对手。', attr: {} },
    { age: [25, 27, 29], text: '正印星再次发力，进修学习让你的能力上了一个台阶。', attr: { intelligence: 1 } },
    { age: [30, 32, 34], text: '财星破印，因为忙于事业忽略了家人，关系有些紧张。', attr: { family: -1, wealth: 1 } },
    { age: [35, 37, 39], text: '食神制杀，化解了一个棘手的难题，口碑大涨。', attr: { intelligence: 1 } },
    { age: [40, 42, 44], text: '比肩帮身，遇到了一群志同道合的伙伴，一起做了一件大事。', attr: {} },
    { age: [45, 48, 50], text: '正财入库，开始为养老做打算，理财更加稳健。', attr: { wealth: 1 } },
    { age: [55, 58, 60], text: '印星归根，回归本心，开始追求精神层面的满足。', attr: { intelligence: 1 } },
    { age: [65, 70, 75], text: '天月二德并临，晚年福气深厚，儿孙满堂。', attr: { family: 1 } },
  ],
};

const usedEvents = new Set();

function applyTalentBonus(talents, attrChange) {
  const bonus = {};
  if (!talents || !attrChange) return bonus;
  for (const talent of talents) {
    if (!talent.effect) continue;
    const attr = talent.effect;
    if (talent.negative) {
      if (attrChange[attr] && attrChange[attr] < 0) {
        bonus[attr] = (bonus[attr] || 0) - 1;
      }
    } else {
      if (attrChange[attr] && attrChange[attr] > 0) {
        bonus[attr] = (bonus[attr] || 0) + 1;
      }
    }
  }
  return bonus;
}

function getTalentEvent(talents, world, age) {
  const worldEvents = TALENT_EVENTS[world];
  if (!worldEvents || !talents) return null;
  for (const talent of talents) {
    const events = worldEvents[talent.name];
    if (!events) continue;
    const match = events.find(e => e.age.includes(age) && !usedEvents.has(e.text));
    if (match) {
      usedEvents.add(match.text);
      return { text: match.text, attr: match.attr || {} };
    }
  }
  return null;
}

function getPlainEvent(world, age) {
  const pool = PLAIN_EVENTS[world] || PLAIN_EVENTS.modern;
  const eligible = pool.filter(e => e.age.includes(age));
  const candidates = eligible.length > 0 ? eligible : pool;
  const unused = candidates.filter(e => !usedEvents.has(e.text));
  const finalPool = unused.length > 0 ? unused : candidates;
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  usedEvents.add(picked.text);
  return picked;
}

function ensureMinChoices(event) {
  if (!event || !event.choices) return event;
  if (event.choices.length >= 2) return event;
  const defaults = [
    { id: 'a', text: '坦然接受' },
    { id: 'b', text: '主动改变' },
    { id: 'c', text: '顺其自然' },
  ];
  const existing = new Set(event.choices.map(c => c.id));
  for (const d of defaults) {
    if (event.choices.length >= 3) break;
    if (!existing.has(d.id)) event.choices.push(d);
  }
  return event;
}

function generateUUID() {
  const { randomUUID } = require('crypto');
  return randomUUID();
}

function isKeyEvent(currentAge, nextAge) {
  if (nextAge - currentAge >= 5) return true;
  if (KEY_AGES.includes(nextAge)) return true;
  if (Math.random() < 0.15) return true;
  return false;
}

function getNextAge(currentAge) {
  const milestones = [3, 6, 12, 15, 18, 22, 25, 28, 32, 38, 45, 50, 58, 65, 72, 78, 85];
  for (const m of milestones) {
    if (m > currentAge) return m;
  }
  return currentAge + 5;
}

const MAX_DAILY_RESETS = 3;

exports.drawTalents = async (req, res) => {
  const { world } = req.body;
  if (!['modern', 'xianxia', 'bazi'].includes(world)) {
    return res.json({ code: 400, msg: '无效世界类型' });
  }

  const result = drawTalents(world);
  res.json({ code: 200, data: result });
  await log('life', `抽取天赋-世界:${world}, 稀有度:${result.rarity}`, { req });
};

exports.refreshTalent = async (req, res) => {
  const { world, rarity, excludeNames, isNegative } = req.body;
  if (!['modern', 'xianxia', 'bazi'].includes(world)) {
    return res.json({ code: 400, msg: '无效世界类型' });
  }
  if (!['common', 'rare', 'epic'].includes(rarity)) {
    return res.json({ code: 400, msg: '无效稀有度' });
  }

  const card = refreshSingle(world, rarity, excludeNames || [], !!isNegative);
  if (!card) {
    return res.json({ code: 400, msg: '没有更多可选天赋' });
  }
  res.json({ code: 200, data: { card } });
};

const MID_GAME_DRAW_AGES = [18, 28, 48, 68, 88];

function getShouldDraw(game, prevAge, nextAge) {
  let midGameDraws = game.getDataValue('mid_game_draws') || {};
  if (typeof midGameDraws === 'string') midGameDraws = JSON.parse(midGameDraws);
  for (const drawAge of MID_GAME_DRAW_AGES) {
    if (drawAge > prevAge && drawAge <= nextAge && !midGameDraws[drawAge]) {
      return drawAge;
    }
  }
  return null;
}

exports.midGameDraw = async (req, res) => {
  try {
    const { gameId, age } = req.body;
    if (!MID_GAME_DRAW_AGES.includes(age)) {
      return res.json({ code: 400, msg: `${age}岁没有天赋抽取机会` });
    }

    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });
    if (game.is_finished) return res.json({ code: 400, msg: '游戏已结束' });

    let midGameDraws = game.getDataValue('mid_game_draws') || {};
    if (typeof midGameDraws === 'string') midGameDraws = JSON.parse(midGameDraws);

    if (midGameDraws[age]) {
      return res.json({ code: 400, msg: `${age}岁的天赋已经抽取过了`, data: midGameDraws[age] });
    }

    const result = drawTalents(game.world);
    midGameDraws[age] = { rarity: result.rarity, drawn: true, selected: null, negative: !!result.negative };

    game.setDataValue('mid_game_draws', { ...midGameDraws });
    game.changed('mid_game_draws', true);
    await game.save();

    res.json({
      code: 200,
      data: {
        age,
        rarity: result.rarity,
        cards: result.cards,
        negative: !!result.negative,
      },
    });
    await log('life', `游戏中抽卡-${age}岁, 稀有度:${result.rarity}, 负面:${result.negative}`, { req });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.midGameSelect = async (req, res) => {
  try {
    const { gameId, age, talent } = req.body;
    if (!MID_GAME_DRAW_AGES.includes(age)) {
      return res.json({ code: 400, msg: '无效年龄' });
    }

    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });
    if (game.is_finished) return res.json({ code: 400, msg: '游戏已结束' });

    let midGameDraws = game.getDataValue('mid_game_draws') || {};
    if (typeof midGameDraws === 'string') midGameDraws = JSON.parse(midGameDraws);

    if (!midGameDraws[age] || !midGameDraws[age].drawn) {
      return res.json({ code: 400, msg: `尚未抽取${age}岁的天赋` });
    }
    if (midGameDraws[age].selected) {
      return res.json({ code: 400, msg: `${age}岁的天赋已选择`, data: midGameDraws[age].selected });
    }

    midGameDraws[age].selected = talent;

    const currentTalents = game.talents || [];
    currentTalents.push(talent);
    game.setDataValue('mid_game_draws', { ...midGameDraws });
    game.changed('mid_game_draws', true);
    game.talents = currentTalents;
    await game.save();

    res.json({
      code: 200,
      data: {
        talents: game.talents,
      },
    });
    await log('life', `游戏中选择天赋-${age}岁: ${talent.name}`, { req });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.createGame = async (req, res) => {
  try {
    const { world, gender, attrs, talents, bazi } = req.body;

    if (!['modern', 'xianxia', 'bazi'].includes(world)) {
      return res.json({ code: 400, msg: '无效世界类型' });
    }
    if (!gender) {
      return res.json({ code: 400, msg: '请选择性别' });
    }

    if (world !== 'bazi') {
      const totalPoints = WORLD_TOTAL_POINTS[world];
      const defaultAttrs = WORLD_ATTRS[world];
      const sum = Object.values(attrs || {}).reduce((a, b) => a + b, 0);
      if (sum !== totalPoints) {
        return res.json({ code: 400, msg: `属性点总数必须为${totalPoints}，当前为${sum}` });
      }
      for (const key of Object.keys(defaultAttrs)) {
        if ((attrs[key] || 0) < 0) {
          return res.json({ code: 400, msg: `${key}不能小于0` });
        }
      }
    }

    const gameId = generateUUID();
    const defaultAttrs = world === 'bazi'
      ? { health: 5, wealth: 5, intelligence: 5, family: 5, appearance: 5 }
      : { ...attrs };

    usedEvents.clear();

    const game = await db.LifeGame.create({
      game_id: gameId,
      world,
      name: '你',
      gender,
      attrs: { ...defaultAttrs, happiness: 50 },
      talents: talents || [],
      bazi: world === 'bazi' ? bazi : null,
      age: 0,
      phase: 'birth',
      is_finished: 0,
      timeline: [],
      current_event: null,
      user_id: req.user?.id || null,
    });

    res.json({
      code: 200,
      data: {
        gameId: game.game_id,
        world: game.world,
        gender: game.gender,
        age: game.age,
        phase: game.phase,
        attrs: game.attrs,
        talents: game.talents,
        bazi: game.bazi,
        isFinished: false,
      },
    });
    await log('life', `创建游戏-世界:${world}, 性别:${gender}`, { req });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

const SYSTEM_PROMPT = `你是人生模拟器AI主持。核心规则：
1. 玩家就是角色本身，你用"你"叙述。所有选项必须是"你"面临的选择，绝不能出现"作为父亲""你会怎么教育"等父母/他人视角。
2. 人生必须有起有落。必须包含：恋爱(18-25岁)、结婚(22-30岁)、生子(24-35岁)、职场变动、亲友离世等重大人生事件。不能一帆风顺，必须穿插挫折、失败、意外。
3. 严格JSON返回。`;

const AGE_CONSTRAINTS = `【约束规则】
- 视角锁定：玩家就是角色。"你"遇到的事，"你"做的选择。0-6岁：被动事件（"你被送进幼儿园""你交了第一个朋友"）。7岁以上：逐步有自主选择。绝不出现父母/他人视角选项。
- 人生大事强制：{age}岁必须发生符合该年龄的人生事件。恋爱(16-25)、失恋(18-30)、结婚(22-32)、生子(24-35)、失业/跳槽(25-50)、亲友离世(40+)、疾病(50+)。不能全是顺利事件。
- 属性因果严格：attrChange必须与事件有明确因果关系。开公司赚钱→wealth+1或+2；拼命工作→wealth+1但health-1、family-1；恋爱成功→family+1；失恋→family-1。禁止无因果的属性变化。创业成功不可能导致家境-1。
- 选项符合年龄：0-6岁本能反应；7-12岁禁止投资/创业/恋爱；13-17岁禁止结婚/购房；18+可涉及成人话题。
- 每次至少1项属性变化，变化幅度-3到+3。
- 天赋影响：事件必须体现玩家天赋的作用。如果有负面天赋（如"拖延症"），负面效果也要在事件中体现。`;

function getWorldHint(world) {
  if (world === 'xianxia') {
    return '修仙世界：事件围绕修炼/境界/门派/灵宝/仙缘。属性含义：health=体质、strength=战力、intelligence=悟性、luck=气运。';
  }
  if (world === 'bazi') {
    return '八字世界：事件结合八字命理/运势起伏，融入传统命理元素。必须严格返回3个不同选项，代表面对命运的不同态度。';
  }
  return '现代都市世界：事件贴近现实生活。';
}

exports.initStory = async (req, res) => {
  const isStream = req.query.stream === '1';
  if (isStream) sseInit(res);
  const sendResult = (data) => {
    if (isStream) {
      sseSend(res, 'result', data);
      res.end();
    } else {
      res.json({ code: 200, data });
    }
  };
  const sendError = (msg) => {
    if (isStream) {
      sseSend(res, 'error', { msg });
      res.end();
    } else {
      res.json({ code: 500, msg });
    }
  };

  try {
    const { gameId } = req.body;
    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });
    if (game.is_finished) return res.json({ code: 400, msg: '游戏已结束' });
    if (game.background) return res.json({ code: 400, msg: '故事已初始化' });

    const worldName = WORLD_NAMES[game.world];
    const talentsStr = game.talents.map(t => `${t.name}(${t.rarity})`).join('、');

    let baziInfo = '';
    if (game.world === 'bazi' && game.bazi) {
      const b = game.bazi;
      baziInfo = `\n八字：${b.yearGan}${b.yearZhi}年 ${b.monthGan}${b.monthZhi}月 ${b.dayGan}${b.dayZhi}日 ${b.hourGan}${b.hourZhi}时`;
    }

    const userPrompt = `【${worldName}】你，${game.gender}性，属性${JSON.stringify(game.attrs)}，天赋：${talentsStr}${baziInfo}

生成出生背景(100字内)：家庭环境+父母简况+出生细节(可结合天赋)。

JSON：{"background":"背景"}`;

    const onStreamChunk = isStream ? (chunk) => sseSend(res, 'chunk', { text: chunk }) : null;
    const aiResult = await aiService.callAIStream(SYSTEM_PROMPT, userPrompt, onStreamChunk);

    game.background = aiResult.background;
    game.timeline = [{ age: 0, event: `出生：${aiResult.background?.substring(0, 80)}...` }];
    await game.save();

    await log('life', `初始化故事-世界:${game.world}`, { req });

    sendResult({ background: game.background });
  } catch (e) {
    sendError(e.message);
  }
};

exports.choose = async (req, res) => {
  const isStream = req.query.stream === '1';
  if (isStream) sseInit(res);
  const sendResult = (data) => {
    if (isStream) {
      sseSend(res, 'result', data);
      res.end();
    } else {
      res.json({ code: 200, data });
    }
  };

  try {
  const { gameId, choiceId, customChoice } = req.body;
  const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
  if (!game) return res.json({ code: 404, msg: '游戏不存在' });
  if (game.is_finished) return res.json({ code: 400, msg: '游戏已结束' });
  await log('life', `做出选择:${choiceId || customChoice}, 年龄:${game.age}`, { req });

    const worldName = WORLD_NAMES[game.world];
    const worldHint = getWorldHint(game.world);
    const talentsStr = game.talents.map(t => `${t.name}(${t.rarity})`).join('、');

    if (!game.current_event) {
      const firstAge = game.world === 'xianxia' ? 4 : 3;

      const userPrompt = `【${worldName}】${worldHint}
你，${game.gender}性，0岁，属性${JSON.stringify(game.attrs)}，天赋：${talentsStr}
背景：${game.background || '普通家庭'}

生成${firstAge}岁第一个关键事件(标题+描述+3选项)。玩家就是${firstAge}岁的孩子，事件必须从"你"的视角描述发生在你身上的事，选项是"你"的反应或被动事件。绝不能用父母视角。
${AGE_CONSTRAINTS.replace('{age}', firstAge)}

JSON：{"log":"时光飞逝,你${firstAge}岁了","attrChange":{},"isDead":false,"nextEvent":{"age":${firstAge},"title":"标题","description":"描述","choices":[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]}}`;

      const aiResult = await aiService.callAI(SYSTEM_PROMPT, userPrompt);

      const attrChange = aiResult.attrChange || {};
      const newAttrs = { ...game.attrs };
      const tBonus1 = applyTalentBonus(game.talents, attrChange);
      const merged1 = { ...attrChange };
      for (const [k, v] of Object.entries(tBonus1)) merged1[k] = (merged1[k] || 0) + v;
      for (const [k, v] of Object.entries(merged1)) {
        if (k in newAttrs) {
          newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
        }
      }

      const timeline = [...(game.timeline || [])];
      for (let a = 1; a < firstAge; a++) {
        const evt = getTalentEvent(game.talents, game.world, a) || getPlainEvent(game.world, a);
        const evtAttr = evt.attr || {};
        for (const [k, v] of Object.entries(evtAttr)) {
          if (k in newAttrs) newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
        }
        timeline.push({ age: a, event: evt.text, attrChange: evtAttr });
      }
      timeline.push({ age: firstAge, event: aiResult.log });

      game.attrs = newAttrs;
      game.timeline = timeline;
      game.age = aiResult.nextEvent?.age || firstAge;
      game.current_event = ensureMinChoices(aiResult.nextEvent);
      await game.save();

      return sendResult({
        gameId: game.game_id,
        age: game.age,
        phase: game.phase,
        log: aiResult.log,
        attrs: game.attrs,
        attrChange,
        timeline: game.timeline,
        nextEvent: game.current_event,
        isFinished: false,
        shouldDrawTalent: getShouldDraw(game, 0, game.age),
      });
    }

    let currentEvent = game.current_event;
    let choiceText = customChoice
      || currentEvent.choices?.find(c => c.id === choiceId)?.text
      || choiceId;

    const timeline = [...(game.timeline || [])];
    const newAttrs = { ...game.attrs };
    let resultLog = `你选择了"${choiceText}"。`;
    const attrChange = {};
    let loopCount = 0;
    const prevAge = game.age;

    while (loopCount < 10) {
      loopCount++;
      const nextAge = getNextAge(game.age);

      if (nextAge > 80 || (nextAge > 75 && Math.random() < 0.3) || newAttrs.health <= 0) {
        const deathDesc = newAttrs.health <= 0
          ? '你的身体终于承受不住，永远地闭上了双眼...'
          : '岁月不饶人，你平静地走完了这一生...';
        timeline.push({ age: game.age, event: `${currentEvent.title}：${resultLog}` });
        timeline.push({ age: game.age, event: deathDesc });
        game.attrs = newAttrs;
        game.timeline = timeline;
        game.is_finished = 1;
        game.current_event = null;
        game.ending_title = '人生落幕';
        game.phase = 'dead';
        game.age = nextAge;
        await game.save();
        return sendResult({
          gameId: game.game_id,
          age: game.age,
          phase: game.phase,
          log: resultLog,
          attrs: game.attrs,
          attrChange,
          timeline: game.timeline,
          nextEvent: null,
          isFinished: true,
        });
      }

      const useAI = isKeyEvent(game.age, nextAge);

      if (useAI) {
        const recentTimeline = (game.timeline || []).slice(-12).map(t => `${t.age}岁:${t.event}`).join('；');

        const userPrompt = `【${worldName}】${worldHint}
你，${game.gender}性，${game.age}岁，属性${JSON.stringify(game.attrs)}，天赋：${talentsStr}
最近履历：${recentTimeline}
上事件：${currentEvent.title}
你的选择：${choiceText}

描述选择结果(20字内)，计算属性变化(至少1项,-2到+2)，生成${nextAge}岁事件(标题+描述30字内)+3选项(每项5字内)。${game.world === 'xianxia' ? '适当推进修炼境界。' : ''}
年龄超75或health<=0可触发死亡。
${AGE_CONSTRAINTS.replace('{age}', nextAge)}

JSON：{"log":"结果","attrChange":{"health":0},"isDead":false,"nextEvent":{"age":${nextAge},"title":"标题","description":"描述","choices":[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]}}`;

        const onStreamChunk = isStream ? (chunk) => sseSend(res, 'chunk', { text: chunk }) : null;
        const aiResult = await aiService.callAIStream(SYSTEM_PROMPT, userPrompt, onStreamChunk);

        const aiAttrChange = aiResult.attrChange || {};
        const tBonus2 = applyTalentBonus(game.talents, aiAttrChange);
        for (const [k, v] of Object.entries(aiAttrChange)) {
          if (k in newAttrs) {
            newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
            attrChange[k] = v;
          }
        }
        for (const [k, v] of Object.entries(tBonus2)) {
          if (k in newAttrs) {
            newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
            attrChange[k] = (attrChange[k] || 0) + v;
          }
        }

        timeline.push({
          age: game.age,
          event: `${currentEvent.title} → ${aiResult.log}`,
        });

        const actualNextAge = aiResult.nextEvent?.age || nextAge;

        if (aiResult.isDead || newAttrs.health <= 0) {
          for (let a = game.age + 1; a <= actualNextAge; a++) {
            const evt = getTalentEvent(game.talents, game.world, a) || getPlainEvent(game.world, a);
            timeline.push({ age: a, event: evt.text, attrChange: evt.attr });
          }
          game.is_finished = 1;
          game.current_event = null;
          game.ending_title = '人生落幕';
          game.phase = 'dead';
          game.age = actualNextAge;
        } else {
          for (let a = game.age + 1; a < actualNextAge; a++) {
            const evt = getTalentEvent(game.talents, game.world, a) || getPlainEvent(game.world, a);
            const evtAttr = evt.attr || {};
            for (const [k, v] of Object.entries(evtAttr)) {
              if (k in newAttrs) {
                newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
              }
            }
            timeline.push({ age: a, event: evt.text, attrChange: evtAttr });
          }
          game.current_event = ensureMinChoices(aiResult.nextEvent);
          game.age = actualNextAge;
        }

        game.attrs = newAttrs;
        game.timeline = timeline;
        await game.save();

        return sendResult({
          gameId: game.game_id,
          age: game.age,
          phase: game.phase,
          log: aiResult.log,
          attrs: game.attrs,
          attrChange,
          timeline: game.timeline,
          nextEvent: game.is_finished ? null : game.current_event,
          isFinished: !!game.is_finished,
          shouldDrawTalent: game.is_finished ? null : getShouldDraw(game, prevAge, game.age),
        });
      } else {
        timeline.push({
          age: game.age,
          event: `${currentEvent.title} → ${resultLog}`,
        });

        for (let a = game.age + 1; a < nextAge; a++) {
          const evt = getTalentEvent(game.talents, game.world, a) || getPlainEvent(game.world, a);
          const evtAttr = evt.attr || {};
          for (const [k, v] of Object.entries(evtAttr)) {
            if (k in newAttrs) {
              newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
              attrChange[k] = (attrChange[k] || 0) + v;
            }
          }
          timeline.push({ age: a, event: evt.text, attrChange: evtAttr });
        }

        game.attrs = newAttrs;
        game.timeline = timeline;
        game.age = nextAge;
        await game.save();

        currentEvent = { title: `${nextAge}岁`, description: '时光飞逝...', choices: [] };
        resultLog = '平淡的岁月悄然流逝...';
        continue;
      }
    }

    game.attrs = newAttrs;
    game.timeline = timeline;
    await game.save();

    return sendResult({
      gameId: game.game_id,
      age: game.age,
      phase: game.phase,
      log: '平淡的岁月悄然流逝...',
      attrs: game.attrs,
      attrChange,
      timeline: game.timeline,
      nextEvent: game.current_event,
      isFinished: false,
      shouldDrawTalent: getShouldDraw(game, prevAge, game.age),
    });
  } catch (e) {
    if (isStream) {
      sseSend(res, 'error', { msg: e.message });
      res.end();
    } else {
      res.json({ code: 500, msg: e.message });
    }
  }
};

exports.finish = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });
    if (!game.is_finished) return res.json({ code: 400, msg: '游戏尚未结束' });
    if (game.ending_summary) {
      return res.json({
        code: 200,
        data: {
          ending: {
            title: game.ending_title,
            cause: `享年${game.age}岁`,
            score: game.score,
            summary: game.ending_summary,
            title_name: game.ending_title_name,
            personality_analysis: game.personality_analysis,
          },
          finalAttrs: game.attrs,
          timeline: game.timeline,
        },
      });
    }

    const worldName = WORLD_NAMES[game.world];
    const talentsStr = game.talents.map(t => `${t.name}(${t.rarity})`).join('、');
    const recentTimeline = game.timeline.slice(-15).map(t => `${t.age}岁:${t.event}`).join('；');

    const userPrompt = `【${worldName}】你，${game.gender}性，享年${game.age}岁
属性${JSON.stringify(game.attrs)}，天赋：${talentsStr}
人生履历：${recentTimeline}

生成：1.人生总结(100字内)2.人生称号3.评分(0-100)4.性格分析(50字内)

JSON：{"summary":"总结","title_name":"称号","score":88,"personality_analysis":"分析"}`;

    const aiResult = await aiService.callAI(SYSTEM_PROMPT, userPrompt);

    game.ending_summary = aiResult.summary;
    game.ending_title_name = aiResult.title_name;
    game.score = aiResult.score;
    game.personality_analysis = aiResult.personality_analysis;
    await game.save();
    await log('life', `游戏结束-享年${game.age}岁, 评分:${aiResult.score}`, { req });

    res.json({
      code: 200,
      data: {
        ending: {
          title: game.ending_title,
          cause: `享年${game.age}岁`,
          score: game.score,
          summary: game.ending_summary,
          title_name: game.ending_title_name,
          personality_analysis: game.personality_analysis,
        },
        finalAttrs: game.attrs,
        timeline: game.timeline,
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const { count, rows } = await db.LifeGame.findAndCountAll({
      where: { user_id: req.user?.id || null },
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize),
    });
    res.json({
      code: 200,
      data: {
        list: rows.map(g => ({
          gameId: g.game_id,
          world: g.world,
          gender: g.gender,
          age: g.age,
          isFinished: !!g.is_finished,
          score: g.score,
          endingTitleName: g.ending_title_name,
          createdAt: g.created_at,
        })),
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.getHistoryDetail = async (req, res) => {
  try {
    const game = await db.LifeGame.findOne({ where: { game_id: req.params.id } });
    if (!game) return res.json({ code: 404, msg: '记录不存在' });
    res.json({ code: 200, data: game });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.deleteHistory = async (req, res) => {
  try {
    const game = await db.LifeGame.findOne({ where: { game_id: req.params.id } });
    if (!game) return res.json({ code: 404, msg: '记录不存在' });
    await game.destroy();
    await log('life', `删除游戏记录:${req.params.id}`, { req });
    res.json({ code: 200, msg: '删除成功' });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.restart = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });

    const defaultAttrs = game.world === 'bazi'
      ? { health: 5, wealth: 5, intelligence: 5, family: 5, appearance: 5, happiness: 50 }
      : (() => {
        const base = WORLD_ATTRS[game.world];
        const attrs = {};
        for (const key of Object.keys(base)) {
          attrs[key] = 0;
        }
        attrs.happiness = 50;
        return attrs;
      })();

    usedEvents.clear();

    game.age = 0;
    game.phase = 'birth';
    game.is_finished = 0;
    game.timeline = [];
    game.background = null;
    game.current_event = null;
    game.ending_title = null;
    game.ending_title_name = null;
    game.score = null;
    game.ending_summary = null;
    game.personality_analysis = null;
    game.attrs = defaultAttrs;
    await game.save();
    await log('life', `重新开始游戏-世界:${game.world}`, { req });

    res.json({
      code: 200,
      data: {
        gameId: game.game_id,
        world: game.world,
        gender: game.gender,
        age: 0,
        phase: 'birth',
        attrs: game.attrs,
        talents: game.talents,
        bazi: game.bazi,
        isFinished: false,
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};
