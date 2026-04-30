const TALENTS = {
  modern: {
    common: [
      { name: '乐天派', desc: '天生的乐观主义者' },
      { name: '夜猫子', desc: '越夜越精神' },
      { name: '手艺人', desc: '心灵手巧，动手能力强' },
      { name: '美食家', desc: '对美食有极高的鉴赏力' },
      { name: '文艺青年', desc: '骨子里的文艺气质' },
      { name: '厨艺精湛', desc: '做出的饭菜让人赞不绝口' },
      { name: '摄影眼', desc: '善于发现美的瞬间' },
      { name: '冷静沉着', desc: '遇事不慌，心态稳定' },
      { name: '学霸体质', desc: '学习效率比别人高' },
      { name: '交际花', desc: '走到哪都能交到朋友' },
      { name: '程序员命', desc: '与代码有着不解之缘' },
      { name: '短视频达人', desc: '天生的镜头感' },
      { name: '政治嗅觉', desc: '对权力游戏有着敏锐直觉' },
      { name: '写作才华', desc: '文字是你最好的武器' },
      { name: '强健体魄', desc: '身体素质过硬' },
    ],
    rare: [
      { name: '过目不忘', desc: '超乎常人的记忆力' },
      { name: '技术天才', desc: '对技术有着极高的天赋' },
      { name: '商业头脑', desc: '敏锐的商业嗅觉' },
      { name: '社交达人', desc: '天生的社交魅力' },
      { name: '领袖气质', desc: '天生就能让人追随' },
      { name: '运动健将', desc: '身体协调性极强' },
      { name: '语言天才', desc: '轻松掌握多种语言' },
      { name: '投资眼光', desc: '精准的投资直觉' },
      { name: '医学天赋', desc: '对医学有天然的理解力' },
      { name: '音乐细胞', desc: '音乐天赋过人' },
      { name: '法律头脑', desc: '逻辑缜密，善于辩论' },
      { name: '军旅情怀', desc: '有着军人的坚毅品格' },
      { name: '富二代', desc: '含着金钥匙出生' },
      { name: '赌运亨通', desc: '运气总站在你这边' },
      { name: '天生丽质', desc: '颜值即是正义' },
    ],
    epic: [
      { name: '天生首富命', desc: '命里带财，注定大富大贵' },
      { name: '命运之子', desc: '命运的宠儿，逢凶化吉' },
      { name: '逆天改命', desc: '不屈服于命运，可逆转乾坤' },
      { name: '天选之人', desc: '冥冥之中自有天意眷顾' },
      { name: '时代传奇', desc: '注定成为这个时代的传奇' },
      { name: '百年一遇', desc: '百年难遇的绝世天才' },
      { name: '天生赢家', desc: '做什么都能成功' },
      { name: '转世重修', desc: '前世记忆觉醒，今生再续辉煌' },
      { name: '开挂人生', desc: '人生如同开了外挂' },
      { name: '逆天颜值', desc: '容颜绝世，倾国倾城' },
      { name: '天生王骨', desc: '天生就是当领导的命' },
      { name: '天命所归', desc: '万事万物皆为你铺路' },
      { name: '金手指', desc: '点石成金的能力' },
      { name: '逆天悟性', desc: '举一反三，触类旁通' },
      { name: '绝世才华', desc: '才华横溢，无人能及' },
    ],
  },
  xianxia: {
    common: [
      { name: '气血旺盛', desc: '气血充沛，修炼根基扎实' },
      { name: '经脉通畅', desc: '经脉畅通，灵力运行无阻' },
      { name: '符道根基', desc: '对符箓之道有基础悟性' },
      { name: '丹田广阔', desc: '丹田容量比常人大' },
      { name: '道心坚定', desc: '向道之心坚不可摧' },
      { name: '体质特殊', desc: '体质与众不同' },
      { name: '佛缘深厚', desc: '与佛门有深厚缘分' },
      { name: '命格不凡', desc: '命中注定不平凡' },
      { name: '血脉觉醒', desc: '体内沉睡着古老血脉' },
      { name: '魔骨天成', desc: '骨骼中蕴含魔性力量' },
      { name: '妖族血脉', desc: '流淌着妖族的血液' },
      { name: '上古传承', desc: '继承了上古修士的衣钵' },
      { name: '根骨清奇', desc: '天生适合修炼的根骨' },
      { name: '灵识初开', desc: '灵识比同龄人早开' },
      { name: '骨骼惊奇', desc: '骨骼结构异于常人' },
    ],
    rare: [
      { name: '天灵根', desc: '万中无一的天灵根' },
      { name: '先天道体', desc: '先天便契合大道' },
      { name: '双灵根', desc: '双灵根资质上佳' },
      { name: '剑骨', desc: '天生剑骨，剑道天赋极高' },
      { name: '丹道天赋', desc: '炼丹奇才' },
      { name: '阵法天赋', desc: '阵法造诣非凡' },
      { name: '符箓天赋', desc: '制符高手' },
      { name: '炼器天赋', desc: '炼器大师潜质' },
      { name: '御兽天赋', desc: '天生能与灵兽沟通' },
      { name: '雷劫抵抗', desc: '渡劫时抵抗力极强' },
      { name: '先天剑意', desc: '天生蕴含剑意' },
      { name: '血脉觉醒', desc: '古老血脉完全觉醒' },
      { name: '魔心通明', desc: '魔道与正道兼修' },
      { name: '道基坚固', desc: '修炼根基无比稳固' },
      { name: '灵泉体质', desc: '体内自生灵泉' },
    ],
    epic: [
      { name: '混沌体质', desc: '传说中与天地同寿的体质' },
      { name: '不灭金身', desc: '肉身不灭，万法不侵' },
      { name: '天眼通', desc: '可洞察天机，看破虚妄' },
      { name: '前世记忆', desc: '前世大能的全部记忆' },
      { name: '仙人遗泽', desc: '远古仙人的传承' },
      { name: '混元无极', desc: '万法归宗，混元一体' },
      { name: '先天剑意', desc: '剑意通神，一剑破万法' },
      { name: '神识远超', desc: '神识覆盖范围远超同阶' },
      { name: '悟性超凡', desc: '看什么功法都能瞬间领悟' },
      { name: '万法归宗', desc: '触类旁通，一法通万法' },
      { name: '混沌灵根', desc: '五行混沌灵根，万古难遇' },
      { name: '天道宠儿', desc: '天道都眷顾于你' },
      { name: '万古奇才', desc: '万古岁月中也难出其一' },
      { name: '先天道胎', desc: '先天孕育大道之胎' },
      { name: '大道至简', desc: '直指大道本源' },
    ],
  },
  bazi: {
    common: [
      { name: '福星高照', desc: '福气常伴左右' },
      { name: '天厨星照', desc: '衣食无忧，口福极佳' },
      { name: '月德贵人', desc: '暗中贵人相助' },
      { name: '华盖星临', desc: '才华出众，见解独到' },
      { name: '太极贵人', desc: '逢凶化吉，遇难呈祥' },
      { name: '学堂星照', desc: '学业顺利，考试运佳' },
      { name: '羊刃护身', desc: '刚毅果决，不畏艰难' },
      { name: '天德合', desc: '品德高尚，人缘极佳' },
      { name: '福德秀气', desc: '气质出众，才德兼备' },
      { name: '星曜庇佑', desc: '众星拱照，运势平稳' },
    ],
    rare: [
      { name: '天乙贵人', desc: '命中最大的贵人星' },
      { name: '文昌星照', desc: '文运亨通，才华横溢' },
      { name: '禄神护体', desc: '禄命随身，财源广进' },
      { name: '将星入命', desc: '有将帅之才，领导力强' },
      { name: '驿马星动', desc: '行万里路，见多识广' },
      { name: '桃花满命', desc: '人缘极好，异性缘佳' },
      { name: '金舆贵人', desc: '出行有贵人，车马无忧' },
      { name: '魁罡贵人', desc: '性格刚强，有大将之风' },
      { name: '国印贵人', desc: '掌权之命，位高权重' },
      { name: '天赦星照', desc: '逢凶化吉，百无禁忌' },
    ],
    epic: [
      { name: '紫微照命', desc: '帝星照命，一生尊贵' },
      { name: '三奇贵人', desc: '三奇齐聚，旷世奇才' },
      { name: '天赦贵命', desc: '天赦降临，大灾不侵' },
      { name: '六甲秘祝', desc: '通晓天机，预知未来' },
      { name: '紫微帝星', desc: '命带帝星，王者之气' },
      { name: '天道贵命', desc: '天道垂青，万般顺利' },
      { name: '龙德贵人', desc: '龙德护身，福泽深厚' },
      { name: '凤阁龙楼', desc: '命中注定飞黄腾达' },
      { name: '天命帝皇', desc: '天命所归，帝王之相' },
      { name: '九五至尊', desc: '命格至尊，万人之上' },
    ],
  },
};

function drawTalents(world) {
  const pool = TALENTS[world];
  if (!pool) return [];

  const results = [];
  const usedNames = new Set();

  for (let i = 0; i < 3; i++) {
    const rand = Math.random();
    let rarity;
    if (rand < 0.1) rarity = 'epic';
    else if (rand < 0.4) rarity = 'rare';
    else rarity = 'common';

    const available = pool[rarity].filter(t => !usedNames.has(t.name));
    if (available.length === 0) {
      const fallback = pool[rarity];
      if (fallback.length > 0) {
        const t = fallback[Math.floor(Math.random() * fallback.length)];
        results.push({ name: t.name, rarity, desc: t.desc });
        usedNames.add(t.name);
      }
      continue;
    }

    const t = available[Math.floor(Math.random() * available.length)];
    results.push({ name: t.name, rarity, desc: t.desc });
    usedNames.add(t.name);
  }

  return results;
}

module.exports = { TALENTS, drawTalents };
