const TALENTS = {
  modern: {
    common: [
      { name: '乐天派', desc: '天生的乐观主义者，笑容是你的通行证', effect: 'family' },
      { name: '夜猫子', desc: '越夜越精神，灵感总在深夜降临', effect: 'intelligence' },
      { name: '手艺人', desc: '心灵手巧，什么东西到你手里都能变废为宝', effect: 'intelligence' },
      { name: '美食家', desc: '对美食有极高的鉴赏力，吃遍天下无敌手', effect: 'health' },
      { name: '文艺青年', desc: '骨子里的文艺气质，生活处处是诗', effect: 'intelligence' },
      { name: '厨艺精湛', desc: '做出的饭菜让人赞不绝口，朋友圈的厨神', effect: 'health' },
      { name: '摄影眼', desc: '善于发现美的瞬间，随手一拍就是大片', effect: 'appearance' },
      { name: '冷静沉着', desc: '遇事不慌，泰山崩于前而色不变', effect: 'intelligence' },
      { name: '学霸体质', desc: '学习效率比别人高一倍，考试从不怯场', effect: 'intelligence' },
      { name: '交际花', desc: '走到哪都能交到朋友，人脉就是你的资产', effect: 'family' },
      { name: '短视频达人', desc: '天生的镜头感，随便拍拍就上万播放', effect: 'appearance' },
      { name: '写作才华', desc: '文字是你最好的武器，笔下生花', effect: 'intelligence' },
      { name: '强健体魄', desc: '身体素质过硬，从不请病假', effect: 'health' },
      { name: '搞笑天赋', desc: '行走的段子手，有你在的地方从不缺笑声', effect: 'family' },
      { name: '超级奶爸', desc: '天生的育儿天赋，孩子王就是你', effect: 'family' },
    ],
    rare: [
      { name: '过目不忘', desc: '超乎常人的记忆力，看一遍就忘不掉', effect: 'intelligence' },
      { name: '技术天才', desc: '对技术有着极高的天赋，代码如诗', effect: 'intelligence' },
      { name: '商业头脑', desc: '敏锐的商业嗅觉，总能嗅到商机', effect: 'wealth' },
      { name: '社交达人', desc: '天生的社交魅力，谁见了你都舒服', effect: 'family' },
      { name: '领袖气质', desc: '天生就能让人追随，团队核心就是你', effect: 'family' },
      { name: '运动健将', desc: '身体协调性极强，什么运动都能快速上手', effect: 'health' },
      { name: '语言天才', desc: '轻松掌握多种语言，走遍世界不愁', effect: 'intelligence' },
      { name: '投资眼光', desc: '精准的投资直觉，买什么涨什么', effect: 'wealth' },
      { name: '医学天赋', desc: '对医学有天然的理解力，天生的好医生', effect: 'health' },
      { name: '音乐细胞', desc: '音乐天赋过人，听一遍就能弹出旋律', effect: 'intelligence' },
      { name: '天生丽质', desc: '颜值即是正义，走到哪都是焦点', effect: 'appearance' },
      { name: '赌运亨通', desc: '运气总站在你这边，逢赌必赢', effect: 'wealth' },
      { name: '人间清醒', desc: '看透本质的能力，从不被表象迷惑', effect: 'intelligence' },
      { name: '社交牛人', desc: '社交场上的王者，逢场作戏无人能及', effect: 'family' },
      { name: '人见人爱', desc: '天生的亲和力，男女老少通吃', effect: 'appearance' },
    ],
    epic: [
      { name: '天生首富命', desc: '命里带财，注定大富大贵，财神转世', effect: 'wealth' },
      { name: '命运之子', desc: '命运的宠儿，逢凶化吉，遇难呈祥', effect: 'family' },
      { name: '逆天改命', desc: '不屈服于命运，可逆转乾坤，逆天而行', effect: 'intelligence' },
      { name: '天选之人', desc: '冥冥之中自有天意眷顾，万事顺遂', effect: 'family' },
      { name: '时代传奇', desc: '注定成为这个时代的传奇，名留青史', effect: 'intelligence' },
      { name: '百年一遇', desc: '百年难遇的绝世天才，举世瞩目', effect: 'intelligence' },
      { name: '天生赢家', desc: '做什么都能成功，人生开了简单模式', effect: 'wealth' },
      { name: '转世重修', desc: '前世记忆觉醒，今生再续辉煌', effect: 'intelligence' },
      { name: '开挂人生', desc: '人生如同开了外挂，处处是捷径', effect: 'wealth' },
      { name: '逆天颜值', desc: '容颜绝世，倾国倾城，万中无一', effect: 'appearance' },
      { name: '天生王骨', desc: '天生就是当领导的命，注定位极人臣', effect: 'family' },
      { name: '天命所归', desc: '万事万物皆为你铺路，宇宙都在帮你', effect: 'family' },
      { name: '金手指', desc: '点石成金的能力，触碰的一切都会增值', effect: 'wealth' },
      { name: '逆天悟性', desc: '举一反三，触类旁通，学什么都秒懂', effect: 'intelligence' },
      { name: '绝世才华', desc: '才华横溢，无人能及，万古流芳', effect: 'intelligence' },
    ],
  },
  xianxia: {
    common: [
      { name: '灵根初显', desc: '灵根资质初显，比同龄人更早踏入修仙之路', effect: 'intelligence' },
      { name: '剑心通明', desc: '对剑道有天然的领悟力，练剑事半功倍', effect: 'strength' },
      { name: '灵药直觉', desc: '天生能辨别灵药，采药从未失手', effect: 'health' },
      { name: '悟性不凡', desc: '参悟功法的速度比同辈快上三分', effect: 'intelligence' },
      { name: '灵兽亲和', desc: '灵兽对你格外亲近，驯兽事半功倍', effect: 'luck' },
      { name: '强健体魄', desc: '肉身比同辈强壮，扛得住高强度修炼', effect: 'health' },
      { name: '灵识敏锐', desc: '灵识范围比同辈远出数丈，危机提前感知', effect: 'intelligence' },
      { name: '阵法天赋', desc: '对阵法有天然的感知力，布阵速度更快', effect: 'intelligence' },
      { name: '道心稳固', desc: '修行路上心魔难侵，根基格外扎实', effect: 'health' },
      { name: '炼丹手感', desc: '火候掌控精准，炼丹成色总比别人好', effect: 'intelligence' },
      { name: '御风之体', desc: '身轻如燕，御剑飞行比别人快上一筹', effect: 'strength' },
      { name: '福运随身', desc: '出门采药总能遇到灵草，运气不错', effect: 'luck' },
    ],
    rare: [
      { name: '天灵根', desc: '修仙界万年难遇的天灵根，修炼速度是常人的数倍', effect: 'intelligence' },
      { name: '剑骨', desc: '天生剑骨，剑道一途无往不利', effect: 'strength' },
      { name: '混沌体质', desc: '体内蕴含混沌之力，肉身强横无比', effect: 'health' },
      { name: '前世记忆', desc: '前世修为碎片觉醒，起点比旁人高出数个境界', effect: 'intelligence' },
      { name: '丹道奇才', desc: '天生的炼丹天赋，丹成率极高', effect: 'intelligence' },
      { name: '先天道体', desc: '与天道法则天然契合，突破几乎无瓶颈', effect: 'intelligence' },
      { name: '灵脉之子', desc: '身处灵脉之上修炼，灵力吸收效率翻倍', effect: 'health' },
      { name: '龙骨凤血', desc: '体内流淌龙凤血脉，战力远超同阶', effect: 'strength' },
      { name: '通灵之体', desc: '与天地灵气沟通无碍，修炼时如鱼得水', effect: 'luck' },
      { name: '神识超群', desc: '神识范围远超同辈，战斗中先机尽占', effect: 'intelligence' },
    ],
    epic: [
      { name: '不死不灭', desc: '肉身不灭，神魂不散，纵使粉身碎骨亦可重生', effect: 'health' },
      { name: '天道宠儿', desc: '天道眷顾，天劫降临时雷劫化为己用', effect: 'luck' },
      { name: '万法归一', desc: '天下万法皆可一念通悟，修为增长速度骇人', effect: 'intelligence' },
      { name: '鸿蒙圣体', desc: '开天辟地级别的体质，修炼任何功法皆为大乘', effect: 'health' },
      { name: '星辰之主', desc: '可引星辰之力为己用，举手投足间星辰坠落', effect: 'strength' },
      { name: '大道之子', desc: '大道法则主动亲近，悟道速度是常人的百倍', effect: 'intelligence' },
      { name: '逆天战体', desc: '战意越强实力越强，越级战斗如同吃饭喝水', effect: 'strength' },
      { name: '造化之主', desc: '夺天地造化，点石成金，化腐朽为神奇', effect: 'luck' },
    ],
  },
  bazi: {
    common: [
      { name: '文昌暗照', desc: '文昌星暗照，学业运势不错，考试总比预想的好', effect: 'intelligence' },
      { name: '食神生财', desc: '食神生财格，靠才华赚钱，收入稳定', effect: 'wealth' },
      { name: '印星护身', desc: '印星护命，长辈缘好，遇事有人帮', effect: 'family' },
      { name: '比肩助力', desc: '比肩入命，朋友运旺，同行者众', effect: 'family' },
      { name: '正官得位', desc: '正官得位，仕途顺遂，升迁有望', effect: 'wealth' },
      { name: '偏财小旺', desc: '偏财运不差，时不时有些意外之财', effect: 'wealth' },
      { name: '禄神随身', desc: '禄神入命，衣食无忧，生活安稳', effect: 'health' },
      { name: '天德合', desc: '天德合入命，逢凶化吉，小人远离', effect: 'luck' },
      { name: '月德贵人', desc: '月德贵人照命，遇事多逢贵人相助', effect: 'family' },
      { name: '红鸾微动', desc: '红鸾星微动，桃花运尚可，异性缘不错', effect: 'appearance' },
    ],
    rare: [
      { name: '天乙贵人', desc: '命带天乙贵人，大灾大难自有贵人化解', effect: 'family' },
      { name: '文昌星照', desc: '文昌星正照命宫，文思泉涌，学业冠绝一方', effect: 'intelligence' },
      { name: '紫微照命', desc: '紫微帝星照命，天生领袖气质，众人追随', effect: 'family' },
      { name: '太极贵人', desc: '太极贵人入命，悟性超群，玄学天赋极高', effect: 'intelligence' },
      { name: '将星入命', desc: '将星入命宫，统帅之才，号令四方', effect: 'wealth' },
      { name: '金舆贵人', desc: '金舆贵人照命，出行遇贵，车马丰足', effect: 'wealth' },
      { name: '天厨食禄', desc: '天厨食禄入命，一生锦衣玉食，口福极佳', effect: 'health' },
      { name: '驿马带财', desc: '驿马星动且带财，走动中得财，出门遇喜', effect: 'wealth' },
      { name: '华盖护身', desc: '华盖星护命，才艺超群，独树一帜', effect: 'intelligence' },
    ],
    epic: [
      { name: '九五至尊', desc: '命格至尊，天命所归，位极人臣不在话下', effect: 'family' },
      { name: '三奇贵人', desc: '三奇贵人齐聚命宫，万人仰望，福泽深厚', effect: 'intelligence' },
      { name: '龙德星照', desc: '龙德星正照，一生命运亨通，万事大吉', effect: 'luck' },
      { name: '天福临命', desc: '天福星临命，福报深厚，一生无灾无难', effect: 'health' },
      { name: '禄马交驰', desc: '禄马交驰大贵格，财官双美，名利双收', effect: 'wealth' },
      { name: '五星朝斗', desc: '五星朝斗大贵格，命格之高百年难遇', effect: 'family' },
    ],
  },
};

const NEGATIVE_TALENTS = {
  modern: {
    common: [
      { name: '拖延症', desc: '什么事都想拖到明天，执行力几乎为零', effect: 'intelligence', negative: true },
      { name: '玻璃心', desc: '受不了任何批评，一碰就碎', effect: 'family', negative: true },
      { name: '三分钟热度', desc: '什么都想学，什么都没学成', effect: 'intelligence', negative: true },
      { name: '月光族体质', desc: '钱在口袋里待不过三天', effect: 'wealth', negative: true },
      { name: '社交恐惧', desc: '跟陌生人说话就手心出汗', effect: 'appearance', negative: true },
      { name: '体弱多病', desc: '三天两头感冒，医院常客', effect: 'health', negative: true },
      { name: '路痴', desc: '出门就迷路，导航也救不了', effect: 'intelligence', negative: true },
      { name: '手残党', desc: '动手能力为零，干啥啥不行', effect: 'intelligence', negative: true },
      { name: '赖床成瘾', desc: '闹钟响十遍也起不来', effect: 'health', negative: true },
      { name: '嘴笨', desc: '明明想夸人，开口就变成骂人', effect: 'family', negative: true },
    ],
    rare: [
      { name: '赌徒心理', desc: '赢了还想赢，输了想翻本', effect: 'wealth', negative: true },
      { name: '桃花劫', desc: '遇到的总是渣男/渣女', effect: 'family', negative: true },
      { name: '倒霉体质', desc: '喝水都能塞牙缝，运气差到离谱', effect: 'health', negative: true },
      { name: '颜控晚期', desc: '只看脸，经常被表面迷惑吃大亏', effect: 'family', negative: true },
      { name: '讨好型人格', desc: '从不敢拒绝别人，活成了老好人', effect: 'family', negative: true },
      { name: '失眠症', desc: '每天凌晨三点还睁着眼，精神状态极差', effect: 'health', negative: true },
      { name: '社畜命', desc: '天生的加班命，到哪都是最累的那个', effect: 'health', negative: true },
      { name: '散财童子', desc: '赚多少花多少，存款永远为零', effect: 'wealth', negative: true },
      { name: '烂桃花体质', desc: '桃花很旺，但全是烂的', effect: 'family', negative: true },
      { name: '选择恐惧', desc: '做什么选择都后悔，错过无数机会', effect: 'wealth', negative: true },
    ],
    epic: [
      { name: '天煞孤星', desc: '与你有缘者皆遭厄运，注定孤独终老', effect: 'family', negative: true },
      { name: '诅咒之体', desc: '做什么都事倍功半，命运处处与你作对', effect: 'intelligence', negative: true },
      { name: '破财命格', desc: '命中无财库，赚再多也留不住', effect: 'wealth', negative: true },
      { name: '短命之相', desc: '命理显示寿元不长，需格外珍惜每一天', effect: 'health', negative: true },
      { name: '六亲缘薄', desc: '与亲人缘分极浅，注定漂泊异乡', effect: 'family', negative: true },
    ],
  },
  xianxia: {
    common: [
      { name: '经脉堵塞', desc: '灵力运行受阻，修炼比别人慢三倍', effect: 'intelligence', negative: true },
      { name: '体寒畏冷', desc: '畏寒怕冷，冬季修炼几乎停滞', effect: 'health', negative: true },
      { name: '资质平庸', desc: '悟性平平，别人一遍会的你要练十遍', effect: 'intelligence', negative: true },
      { name: '灵气过敏', desc: '灵气浓度一高就头晕，限制修炼效率', effect: 'strength', negative: true },
      { name: '记忆衰退', desc: '刚学的心法转头就忘', effect: 'intelligence', negative: true },
      { name: '体质虚弱', desc: '肉身孱弱，扛不住高强度修炼', effect: 'health', negative: true },
      { name: '五音不全', desc: '无法驾驭音律类法术', effect: 'luck', negative: true },
      { name: '夜盲', desc: '夜间视力极差，无法夜间修炼', effect: 'luck', negative: true },
    ],
    rare: [
      { name: '走火入魔', desc: '修炼时容易失控，暗伤经脉', effect: 'health', negative: true },
      { name: '心魔种子', desc: '修炼越深，心魔越强，时时受其侵扰', effect: 'health', negative: true },
      { name: '五行相克', desc: '五行属性互相排斥，功法难以精进', effect: 'strength', negative: true },
      { name: '灵根暗伤', desc: '灵根有隐患，突破境界时容易反噬', effect: 'intelligence', negative: true },
      { name: '妖魔窥视', desc: '总被低阶妖兽盯上，不得安宁', effect: 'luck', negative: true },
      { name: '道心蒙尘', desc: '每隔数年道心动摇，修为倒退', effect: 'intelligence', negative: true },
      { name: '因果缠身', desc: '前世因果未了，厄运如影随形', effect: 'luck', negative: true },
    ],
    epic: [
      { name: '天煞孤星', desc: '命带天煞，亲近之人皆遭横祸', effect: 'luck', negative: true },
      { name: '道基崩碎', desc: '道基有裂痕，修为随时可能崩塌', effect: 'health', negative: true },
      { name: '万劫不复', desc: '每渡一次劫，根基就损一分', effect: 'strength', negative: true },
      { name: '宿命之敌', desc: '命中注定有一个无法战胜的对手', effect: 'luck', negative: true },
      { name: '魔血觉醒', desc: '体内流淌魔血，正道功法难以修炼', effect: 'intelligence', negative: true },
    ],
  },
  bazi: {
    common: [
      { name: '劫财星动', desc: '财运总被截走，辛苦赚来一场空', effect: 'wealth', negative: true },
      { name: '伤官见官', desc: '性格叛逆，容易与权威发生冲突', effect: 'family', negative: true },
      { name: '桃花带煞', desc: '感情波折不断，烂桃花纠缠不清', effect: 'appearance', negative: true },
      { name: '食神受制', desc: '才华被压抑，做事总是差临门一脚', effect: 'intelligence', negative: true },
      { name: '孤辰入命', desc: '独来独往的命格，人缘不佳', effect: 'family', negative: true },
      { name: '亡神纠缠', desc: '小灾不断，意外频发', effect: 'health', negative: true },
      { name: '破军星照', desc: '做事容易冲动，事后后悔', effect: 'wealth', negative: true },
      { name: '丧门星临', desc: '近期运势低迷，诸事不顺', effect: 'luck', negative: true },
    ],
    rare: [
      { name: '七杀攻身', desc: '小人暗害，压力巨大，举步维艰', effect: 'family', negative: true },
      { name: '枭神夺食', desc: '才华被彻底封印，怀才不遇', effect: 'intelligence', negative: true },
      { name: '羊刃冲破', desc: '命中带刀，血光之灾在所难免', effect: 'health', negative: true },
      { name: '天狗食禄', desc: '禄星被食，到手的财运总能溜走', effect: 'wealth', negative: true },
      { name: '寡宿守命', desc: '命带孤寡，婚姻之路坎坷', effect: 'family', negative: true },
      { name: '灾煞入宫', desc: '灾祸连连，需要处处小心', effect: 'health', negative: true },
    ],
    epic: [
      { name: '十恶大败', desc: '命中最凶之格，事事难成，处处碰壁', effect: 'wealth', negative: true },
      { name: '天罗地网', desc: '命运如牢笼，挣扎只会越陷越深', effect: 'luck', negative: true },
      { name: '五鬼闹判', desc: '五鬼缠身，家宅不宁，事业崩塌', effect: 'family', negative: true },
      { name: '命犯太岁', desc: '太岁当头坐，无喜恐有祸', effect: 'health', negative: true },
      { name: '六亲刑克', desc: '克父克母克妻克子，六亲缘尽', effect: 'family', negative: true },
    ],
  },
};

const TALENT_EVENTS = {
  modern: {
    '过目不忘': [
      { age: [6, 7, 8, 9, 10], text: '凭借过目不忘的天赋，你轻松背下了整篇课文，老师当众表扬了你。', attr: { intelligence: 1 } },
      { age: [16, 17, 18], text: '过目不忘的能力让你在考试中如鱼得水，复习效率是别人的三倍。', attr: { intelligence: 1 } },
    ],
    '商业头脑': [
      { age: [10, 11, 12], text: '你用零花钱在学校做起了小买卖，一个学期赚了好几十块。', attr: { wealth: 1 } },
      { age: [22, 24, 26], text: '凭借敏锐的商业嗅觉，你发现了一个市场空白，准备大干一场。', attr: { wealth: 1 } },
    ],
    '运动健将': [
      { age: [8, 9, 10, 11], text: '在校运会上你一举拿了三个第一，成了学校的体育明星。', attr: { health: 1 } },
      { age: [16, 17, 18], text: '被选入校队，每天高强度训练让你的身体素质更上一层楼。', attr: { health: 1 } },
    ],
    '天生丽质': [
      { age: [14, 15, 16], text: '随着年龄增长，你的颜值优势越来越明显，走到哪都是焦点。', attr: { appearance: 1 } },
      { age: [20, 22, 24], text: '有人建议你去当模特，你的照片在朋友圈里总是获赞最多的。', attr: { appearance: 1 } },
    ],
    '社交达人': [
      { age: [10, 11, 12], text: '你轻松成为了班里的核心人物，谁有什么事都愿意找你聊。', attr: { family: 1 } },
      { age: [25, 27, 29], text: '你的人脉圈子越来越大，各行各业的朋友都有。', attr: { family: 1 } },
    ],
    '投资眼光': [
      { age: [20, 22, 24], text: '第一次尝试投资基金就赚了一笔，你觉得找到了适合自己的路。', attr: { wealth: 1 } },
      { age: [30, 32, 34], text: '一次精准的投资判断让你小赚了一笔，同事们纷纷来取经。', attr: { wealth: 1 } },
    ],
    '天生首富命': [
      { age: [7, 8, 9], text: '小时候家里意外获得一笔拆迁款，生活条件突然好了很多。', attr: { wealth: 2 } },
      { age: [25, 28, 30], text: '你无意间参与的创业项目突然爆火，身价一夜暴涨。', attr: { wealth: 2 } },
      { age: [45, 50, 55], text: '多年积累的财富让你登上了本地富豪榜，媒体争相采访。', attr: { wealth: 1 } },
    ],
    '命运之子': [
      { age: [5, 6, 7], text: '一次意外中你毫发无伤，大人们都说这孩子命大。', attr: {} },
      { age: [20, 22, 24], text: '在最绝望的时候，一个意想不到的机会从天而降，扭转了局面。', attr: { family: 1 } },
    ],
    '逆天改命': [
      { age: [15, 16, 17], text: '面对看似无法改变的困境，你凭着一股不服输的劲硬是闯出了一条路。', attr: { intelligence: 1 } },
      { age: [35, 38, 40], text: '所有人都说你完了，但你硬是逆风翻盘，打了一个漂亮的翻身仗。', attr: { intelligence: 1, wealth: 1 } },
    ],
    '逆天颜值': [
      { age: [13, 14, 15], text: '青春期你的颜值开始暴击，走在路上经常被搭讪。', attr: { appearance: 2 } },
      { age: [20, 22, 24], text: '你的容貌堪比明星，有人甚至以为你是哪个偶像团体出身的。', attr: { appearance: 1 } },
    ],
    '金手指': [
      { age: [18, 20, 22], text: '你随便尝试的第一个项目就赚到了第一桶金，仿佛一切都是注定的。', attr: { wealth: 2 } },
      { age: [35, 38, 40], text: '你投资的每一家公司都在增值，别人都叫你"点金手"。', attr: { wealth: 1 } },
    ],
    '开挂人生': [
      { age: [12, 13, 14], text: '考试蒙的题全对，老师怀疑你作弊，但监考证明你是清白的。', attr: { intelligence: 1 } },
      { age: [25, 27, 29], text: '工作中遇到的每个难题都能轻松化解，仿佛有人在暗中帮你。', attr: { wealth: 1 } },
    ],
  },
  xianxia: {
    '天灵根': [
      { age: [6, 7, 8], text: '天灵根的资质让宗门长老亲自来考察，当场收你为关门弟子。', attr: { intelligence: 1 } },
      { age: [15, 16, 17], text: '同辈弟子还在苦苦修炼，你已经轻松突破到了新的境界。', attr: { intelligence: 1 } },
    ],
    '剑骨': [
      { age: [8, 9, 10], text: '第一次握剑就引动剑气，剑道长老看你的眼神都变了。', attr: { strength: 1 } },
      { age: [18, 20, 22], text: '你的一剑已经能劈开山石，宗门上下都议论纷纷。', attr: { strength: 1 } },
    ],
    '混沌体质': [
      { age: [5, 6, 7], text: '你体内沉睡的混沌之力初次觉醒，方圆百里的灵气朝你涌来。', attr: { health: 2 } },
      { age: [25, 28, 30], text: '混沌体质彻底觉醒，你的肉身变得几乎不可摧毁。', attr: { health: 2 } },
    ],
    '前世记忆': [
      { age: [3, 4, 5], text: '梦中浮现前世的画面，你莫名其妙学会了一门失传的功法。', attr: { intelligence: 1 } },
      { age: [20, 22, 24], text: '前世记忆逐渐完整，你回忆起了一段惊天动地的过往。', attr: { intelligence: 1 } },
    ],
    '不死不灭': [
      { age: [10, 12, 14], text: '一次历练中受了致命伤，却在一夜之间完全恢复，连你自己都吓了一跳。', attr: { health: 2 } },
      { age: [40, 45, 50], text: '同辈修士都已老去，你的容貌却毫无变化，寿元似乎无穷无尽。', attr: { health: 1 } },
    ],
    '天道宠儿': [
      { age: [8, 9, 10], text: '修炼时天空出现异象，一道金光直直落在你身上，灵力暴涨。', attr: { luck: 2 } },
      { age: [30, 35, 38], text: '你每到一处宝地，天地机缘便主动向你靠拢。', attr: { luck: 1 } },
    ],
  },
  bazi: {
    '天乙贵人': [
      { age: [10, 12, 14], text: '天乙贵人入命，一位德高望重的长辈主动提携你，给你指明了方向。', attr: { family: 1 } },
      { age: [25, 28, 30], text: '事业低谷时，命中贵人现身，一番话让你豁然开朗。', attr: { family: 1 } },
    ],
    '文昌星照': [
      { age: [8, 9, 10], text: '文昌星照命，今年学业运势极旺，作文竞赛拿了一等奖。', attr: { intelligence: 1 } },
      { age: [16, 17, 18], text: '文昌星再次发力，高考超常发挥，考出了远超平时的成绩。', attr: { intelligence: 1 } },
    ],
    '紫微照命': [
      { age: [15, 16, 17], text: '紫微帝星照命，你在同龄人中脱颖而出，被选为学生代表。', attr: { family: 1 } },
      { age: [30, 32, 34], text: '帝星力量显现，你被提拔到了一个重要的位置。', attr: { family: 1, wealth: 1 } },
    ],
    '九五至尊': [
      { age: [20, 22, 24], text: '命格至尊开始显露，无论在哪里你总能成为核心人物。', attr: { family: 2 } },
      { age: [40, 42, 44], text: '九五之命完全觉醒，你的事业达到了常人难以企及的高度。', attr: { family: 1, wealth: 1 } },
    ],
    '三奇贵人': [
      { age: [12, 14, 16], text: '三奇齐聚，你在某个领域展现出了惊人的天赋，令专家刮目相看。', attr: { intelligence: 1 } },
      { age: [28, 30, 32], text: '三奇贵人的力量再次爆发，你做出了一个改变命运的决定。', attr: { intelligence: 1 } },
    ],
  },
};

function pickRarity() {
  const rand = Math.random();
  if (rand < 0.15) return 'epic';
  if (rand < 0.50) return 'rare';
  return 'common';
}

function drawTalents(world) {
  const pool = TALENTS[world];
  const negPool = NEGATIVE_TALENTS[world];
  if (!pool) return { rarity: 'common', cards: [], negative: false };

  const isNegative = Math.random() < 0.5;
  const rarity = pickRarity();
  const cards = [];
  const usedNames = new Set();

  const source = isNegative ? (negPool && negPool[rarity]) : pool[rarity];
  if (!source || source.length === 0) return { rarity, cards: [], negative: false };

  for (let i = 0; i < 3; i++) {
    const available = source.filter(t => !usedNames.has(t.name));
    if (available.length === 0) break;
    const t = available[Math.floor(Math.random() * available.length)];
    cards.push({
      name: t.name, rarity, desc: t.desc, effect: t.effect,
      ...(isNegative ? { negative: true } : {}),
    });
    usedNames.add(t.name);
  }

  return { rarity, cards, negative: isNegative };
}

function refreshSingle(world, rarity, excludeNames, isNegative) {
  const pool = isNegative ? NEGATIVE_TALENTS[world] : TALENTS[world];
  if (!pool || !pool[rarity]) return null;

  const available = pool[rarity].filter(t => !excludeNames.includes(t.name));
  if (available.length === 0) return null;

  const t = available[Math.floor(Math.random() * available.length)];
  return {
    name: t.name, rarity, desc: t.desc, effect: t.effect,
    ...(isNegative ? { negative: true } : {}),
  };
}

module.exports = { TALENTS, TALENT_EVENTS, NEGATIVE_TALENTS, drawTalents, refreshSingle };
