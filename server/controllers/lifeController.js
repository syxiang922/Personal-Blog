const db = require('../models');
const { drawTalents } = require('../services/lifeTalents');
const aiService = require('../services/aiService');

const MAX_DAILY_DRAWS = 30;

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
  modern: 25,
  xianxia: 20,
};

const KEY_AGES = [0, 6, 12, 18, 25, 35, 50, 65, 75];

const PLAIN_EVENTS = {
  modern: [
    '平平无奇的一年，日子波澜不惊地度过了。',
    '这一年没有什么特别的事情发生，生活照常进行。',
    '普通的一年，每天重复着相似的生活节奏。',
    '岁月静好，这一年过得平淡而安稳。',
    '波澜不惊的一年，没什么值得记住的大事。',
    '平静的一年，生活在不知不觉中流淌。',
    '这一年就这样过去了，没有什么特别的记忆。',
    '平平淡淡的一年，平淡中也有小小的幸福。',
  ],
  xianxia: [
    '平淡的一年，修为稳步增长，没什么机缘。',
    '潜心修炼的一年，境界稳固了不少。',
    '平凡的一年，日常修炼，波澜不惊。',
    '按部就班地修炼，没有遇到什么奇遇。',
    '闭关苦修了一年，虽无大进，根基更加扎实。',
    '平静的修炼岁月，灵力缓缓增长。',
  ],
  bazi: [
    '流年平稳，运势中规中矩，平淡度过。',
    '命理无大波动，这一年波澜不惊。',
    '运势平平，安稳地度过了这一年。',
    '流年无冲无合，生活平静如水。',
    '五行调和的一年，平稳度过。',
    '命局安稳，无大起大落，岁月静好。',
  ],
};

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

function getPlainEvent(world) {
  const pool = PLAIN_EVENTS[world] || PLAIN_EVENTS.modern;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getNextAge(currentAge) {
  const age = currentAge;
  if (age <= 3) return age + 2;
  if (age <= 6) return age + Math.floor(Math.random() * 2) + 2;
  if (age <= 12) return age + Math.floor(Math.random() * 2) + 2;
  if (age <= 18) return age + Math.floor(Math.random() * 2) + 2;
  if (age <= 45) return age + Math.floor(Math.random() * 4) + 3;
  return age + Math.floor(Math.random() * 4) + 3;
}

const MAX_DAILY_RESETS = 3;

exports.drawTalents = async (req, res) => {
  const { world, sessionId } = req.body;
  if (!['modern', 'xianxia', 'bazi'].includes(world)) {
    return res.json({ code: 400, msg: '无效世界类型' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const resetKey = `talent_reset_${today}_${sessionId || 'anon'}`;
  const existing = await db.SiteConfig.findOne({ where: { key: resetKey } });
  const usedResets = existing ? parseInt(existing.value) : 0;

  res.json({
    code: 200,
    data: {
      talents: drawTalents(world),
      resetsRemaining: MAX_DAILY_RESETS - usedResets,
    },
  });
};

exports.resetTalents = async (req, res) => {
  const { world, sessionId } = req.body;
  if (!['modern', 'xianxia', 'bazi'].includes(world)) {
    return res.json({ code: 400, msg: '无效世界类型' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const resetKey = `talent_reset_${today}_${sessionId || 'anon'}`;
  const existing = await db.SiteConfig.findOne({ where: { key: resetKey } });
  const usedResets = existing ? parseInt(existing.value) : 0;

  if (usedResets >= MAX_DAILY_RESETS) {
    return res.json({ code: 400, msg: `今日重置次数已用完（${MAX_DAILY_RESETS}次/天）`, data: { resetsRemaining: 0 } });
  }

  await db.SiteConfig.upsert({ key: resetKey, value: String(usedResets + 1) });
  res.json({
    code: 200,
    data: {
      talents: drawTalents(world),
      resetsRemaining: MAX_DAILY_RESETS - usedResets - 1,
    },
  });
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
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.initStory = async (req, res) => {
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
      baziInfo = `\n【八字】${b.yearGan}${b.yearZhi}年 ${b.monthGan}${b.monthZhi}月 ${b.dayGan}${b.dayZhi}日 ${b.hourGan}${b.hourZhi}时`;
    }

    const systemPrompt = `你是人生模拟器AI主持,用第二人称,JSON返回。`;

    const userPrompt = `世界:${worldName} 你,${game.gender}性 属性:${JSON.stringify(game.attrs)} 天赋:${talentsStr}${baziInfo}

生成出生背景(100字内):家庭环境+父母+出生细节(可结合天赋)。

JSON返回:{"background":"背景"}`;;

    const aiResult = await aiService.callAI(systemPrompt, userPrompt);

    game.background = aiResult.background;
    game.timeline = [{ age: 0, event: `出生：${aiResult.background?.substring(0, 80)}...` }];
    await game.save();

    res.json({
      code: 200,
      data: {
        background: game.background,
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
  }
};

exports.choose = async (req, res) => {
  try {
    const { gameId, choiceId, customChoice } = req.body;
    const game = await db.LifeGame.findOne({ where: { game_id: gameId } });
    if (!game) return res.json({ code: 404, msg: '游戏不存在' });
    if (game.is_finished) return res.json({ code: 400, msg: '游戏已结束' });

    const worldName = WORLD_NAMES[game.world];
    const talentsStr = game.talents.map(t => `${t.name}(${t.rarity})`).join('、');

    if (!game.current_event) {
      const systemPrompt = `你是人生模拟器AI主持,用第二人称,JSON返回。`;

      let worldHint = '';
      if (game.world === 'xianxia') {
        worldHint = `\n这是修仙世界，事件应围绕修炼、境界突破、门派、灵宝、仙缘等展开。属性含义：health=体质、strength=战力、intelligence=悟性、luck=气运。`;
      } else if (game.world === 'bazi') {
        worldHint = `\n这是八字世界，事件应结合八字命理、运势起伏展开，融入传统命理元素。`;
      } else {
        worldHint = `\n这是现代都市世界，事件应贴近现实生活。`;
      }

      const firstAge = game.world === 'xianxia' ? 4 : 3;

      const userPrompt = `世界:${worldName}${worldHint} 你,${game.gender}性,0岁 属性:${JSON.stringify(game.attrs)} 天赋:${talentsStr} 背景:${game.background || '普通家庭'}

生成${firstAge}岁的第一个关键事件(标题+描述+3选项)。事件需符合幼儿年龄特征。

JSON返回:{"log":"时光飞逝,你${firstAge}岁了","attrChange":{},"isDead":false,"nextEvent":{"age":${firstAge},"title":"标题","description":"描述","choices":[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]}}`;

      const aiResult = await aiService.callAI(systemPrompt, userPrompt);

      const attrChange = aiResult.attrChange || {};
      const newAttrs = { ...game.attrs };
      for (const [k, v] of Object.entries(attrChange)) {
        if (k in newAttrs) {
          newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
        }
      }

      const timeline = [...(game.timeline || [])];
      for (let a = 1; a < firstAge; a++) {
        timeline.push({ age: a, event: getPlainEvent(game.world) });
      }
      timeline.push({ age: firstAge, event: aiResult.log });

      game.attrs = newAttrs;
      game.timeline = timeline;
      game.age = aiResult.nextEvent?.age || firstAge;
      game.current_event = aiResult.nextEvent;
      await game.save();

      return res.json({
        code: 200,
        data: {
          gameId: game.game_id,
          age: game.age,
          phase: game.phase,
          log: aiResult.log,
          attrs: game.attrs,
          attrChange,
          timeline: game.timeline,
          nextEvent: game.current_event,
          isFinished: false,
        },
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
        return res.json({
          code: 200,
          data: {
            gameId: game.game_id,
            age: game.age,
            phase: game.phase,
            log: resultLog,
            attrs: game.attrs,
            attrChange,
            timeline: game.timeline,
            nextEvent: null,
            isFinished: true,
          },
        });
      }

      const useAI = isKeyEvent(game.age, nextAge);

      if (useAI) {
      const systemPrompt = `你是人生模拟器AI主持,用第二人称,JSON返回。`;

      let worldHint = '';
      if (game.world === 'xianxia') {
        worldHint = `\n这是修仙世界，事件应围绕修炼、境界突破、门派、灵宝、仙缘等展开。属性含义：health=体质、strength=战力、intelligence=悟性、luck=气运。`;
      } else if (game.world === 'bazi') {
        worldHint = `\n这是八字世界，事件应结合八字命理、运势起伏展开，融入传统命理元素。`;
      } else {
        worldHint = `\n这是现代都市世界，事件应贴近现实生活。`;
      }

      const userPrompt = `世界:${worldName}${worldHint}
你,${game.gender}性,${game.age}岁 属性:${JSON.stringify(game.attrs)} 天赋:${talentsStr}
上事件:${currentEvent.title} 你的选择:${choiceText}

描述选择结果(20字内),计算属性变化(至少1项变化,-2到+2),生成${nextAge}岁事件(标题+描述30字内)+3选项(每项5字内)。${game.world === 'xianxia' ? '适当推进修炼境界。' : ''}
年龄超75或health<=0可触发死亡。

JSON返回:{"log":"结果","attrChange":{"health":0},"isDead":false,"nextEvent":{"age":${nextAge},"title":"标题","description":"描述","choices":[{"id":"a","text":"A"},{"id":"b","text":"B"},{"id":"c","text":"C"}]}}`;

      const aiResult = await aiService.callAI(systemPrompt, userPrompt);

      const aiAttrChange = aiResult.attrChange || {};
      for (const [k, v] of Object.entries(aiAttrChange)) {
        if (k in newAttrs) {
          newAttrs[k] = Math.max(0, Math.min(10, (newAttrs[k] || 0) + v));
          attrChange[k] = v;
        }
      }

      timeline.push({
        age: game.age,
        event: `${currentEvent.title} → ${aiResult.log}`,
      });

      const actualNextAge = aiResult.nextEvent?.age || nextAge;

      if (aiResult.isDead || newAttrs.health <= 0) {
        for (let a = game.age + 1; a <= actualNextAge; a++) {
          timeline.push({ age: a, event: getPlainEvent(game.world) });
        }
        game.is_finished = 1;
        game.current_event = null;
        game.ending_title = '人生落幕';
        game.phase = 'dead';
        game.age = actualNextAge;
      } else {
        game.current_event = aiResult.nextEvent;
        game.age = actualNextAge;
      }

      game.attrs = newAttrs;
      game.timeline = timeline;
      await game.save();

      return res.json({
        code: 200,
        data: {
          gameId: game.game_id,
          age: game.age,
          phase: game.phase,
          log: aiResult.log,
          attrs: game.attrs,
          attrChange,
          timeline: game.timeline,
          nextEvent: game.is_finished ? null : game.current_event,
          isFinished: !!game.is_finished,
        },
      });
      } else {
        const attrKeys = Object.keys(WORLD_ATTRS[game.world] || WORLD_ATTRS.modern);
        const randomKey = attrKeys[Math.floor(Math.random() * attrKeys.length)];
        const randomChange = Math.random() < 0.5 ? (Math.random() < 0.5 ? 1 : -1) : 0;
        if (randomChange !== 0) {
          newAttrs[randomKey] = Math.max(0, Math.min(10, (newAttrs[randomKey] || 0) + randomChange));
          attrChange[randomKey] = randomChange;
        }

        timeline.push({
          age: game.age,
          event: `${currentEvent.title} → ${resultLog}`,
        });

        for (let a = game.age + 1; a < nextAge; a++) {
          timeline.push({ age: a, event: getPlainEvent(game.world) });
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

    return res.json({
      code: 200,
      data: {
        gameId: game.game_id,
        age: game.age,
        phase: game.phase,
        log: '平淡的岁月悄然流逝...',
        attrs: game.attrs,
        attrChange,
        timeline: game.timeline,
        nextEvent: game.current_event,
        isFinished: false,
      },
    });
  } catch (e) {
    res.json({ code: 500, msg: e.message });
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

    const systemPrompt = `你是人生模拟器AI主持,用第二人称,JSON返回。`;

    const userPrompt = `世界:${worldName} 你,${game.gender}性,享年${game.age}岁 属性:${JSON.stringify(game.attrs)} 天赋:${talentsStr} 履历:${JSON.stringify(game.timeline.slice(-15))}

生成:1.人生总结(100字内)2.人生称号3.评分(0-100)4.性格分析(50字内)

JSON返回:{"summary":"总结","title_name":"称号","score":88,"personality_analysis":"分析"}`;

    const aiResult = await aiService.callAI(systemPrompt, userPrompt);

    game.ending_summary = aiResult.summary;
    game.ending_title_name = aiResult.title_name;
    game.score = aiResult.score;
    game.personality_analysis = aiResult.personality_analysis;
    await game.save();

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
