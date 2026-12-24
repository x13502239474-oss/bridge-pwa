import { Contract, createFixedDeal, Deal, makeCard, Card } from '../../engine';

export interface DeclarerCheckpoint {
  trickNumber: number;
  title: string;
  guidance: string;
}

export interface DeclarerDrill {
  id: string;
  theme:
    | '数赢墩'
    | '数输墩'
    | '建立长套'
    | '处理进手张'
    | '飞牌'
    | '清将'
    | '将吃'
    | '安全打法'
    | '忍让'
    | '推断分布';
  title: string;
  difficulty: '入门' | '基础' | '进阶';
  deal: Deal;
  contract: Contract;
  openingLead: Card;
  knownInfo: string;
  problemStatement: string;
  checkpoints: DeclarerCheckpoint[];
  solutionSummary: string;
}

/**
 * Helper to build a guaranteed valid 52-card deal from explicit N/S/E/W hand specs.
 * Every deal is verified by createFixedDeal (13 cards per seat, 52 unique cards).
 */
function buildDeclarerDeal(
  boardNumber: number,
  hands: { N: string; E: string; S: string; W: string }
): Deal {
  return createFixedDeal(boardNumber, hands, { dealer: 'S', vulnerability: 'NONE' });
}

export const DECLARER_DRILLS: readonly DeclarerDrill[] = [
  {
    id: 'dec-01',
    theme: '数赢墩',
    title: '3NT 先数顶张，一招建立方块长套',
    difficulty: '入门',
    deal: buildDeclarerDeal(1, {
      N: 'S:862 H:KQ3 D:852 C:A962',
      S: 'S:AK5 H:A84 D:KQJ93 C:74',
      W: 'S:Q1094 H:J962 D:76 C:K85',
      E: 'S:J73 H:1075 D:A104 C:QJ103',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('S', 4),
    knownInfo: '无将定约 3NT，目标至少赢得 9 墩。西家首攻 ♠4。',
    problemStatement: '先数清现成顶张有几墩（♠2 + ♥3 + ♣1 = 6 墩），还差 3 墩该从哪门花色赚出来？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '第 1 墩停顿计划',
        guidance: '用手里 ♠K 或 ♠A 吃进首攻后，不要急着把红桃和梅花顶张全拔光！立刻先打方块把对手的 ♦A 逼出来。',
      },
      {
        trickNumber: 3,
        title: '建立长套后收割',
        guidance: '一旦对手交出 ♦A，你剩下的 4 张方块全成赢张，总计 10 墩轻松超额完成 3NT！',
      },
    ],
    solutionSummary: '吃进首攻后优先打方块逼出东家的 ♦A，建立 4 个方块赢墩，轻松赢得 10 墩（3NT+1）。',
  },
  {
    id: 'dec-02',
    theme: '建立长套',
    title: '3NT 靠 8 张梅花把小牌变成大赢墩',
    difficulty: '入门',
    deal: buildDeclarerDeal(2, {
      N: 'S:A74 H:853 D:A62 C:KQ84',
      S: 'S:KQ2 H:A64 D:K95 C:J972',
      W: 'S:J1096 H:KQ107 D:Q84 C:63',
      E: 'S:853 H:J92 D:J1073 C:A105',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('H', 13),
    knownInfo: '3NT 目标 9 墩。西家首攻 ♥K（来自 ♥KQ107）。你现成顶张只有 ♠3 + ♥1 + ♦2 = 6 墩。',
    problemStatement: '如何从 8 张梅花中稳定发展出 3 个额外赢墩，赶在对手打通红桃前完成 3NT？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '迅速行动',
        guidance: '用 ♥A 赢进后立刻攻梅花逼出东家 ♣A！只要外面梅花 3-2 分布，你立刻多出 3 墩梅花，正好 9 墩！',
      },
    ],
    solutionSummary: '赢进 ♥A 后直接打梅花，交出 ♣A 后兑现 3 墩梅花 + 3 黑桃 + 2 方块 + 1 红桃 = 9 墩成约。',
  },
  {
    id: 'dec-03',
    theme: '处理进手张',
    title: '保护明手唯一桥梁 ♠A',
    difficulty: '入门',
    deal: buildDeclarerDeal(3, {
      N: 'S:A63 H:752 D:84 C:KQJ85',
      S: 'S:K94 H:AK8 D:AK753 C:72',
      W: 'S:QJ107 H:QJ106 D:J92 C:64',
      E: 'S:852 H:943 D:Q106 C:A1093',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('S', 12),
    knownInfo: '3NT 目标 9 墩。西家首攻 ♠Q。现成顶张：♠2 + ♥2 + ♦2 = 6 墩，必须靠明手 5 张梅花赚 4 墩！',
    problemStatement: '关键考点：第 1 墩首攻 ♠Q，你应该用手里 ♠K 吃，还是用明手 ♠A 吃？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '进手张生死抉择！',
        guidance: '千万不要用明手 ♠A 吃第 1 墩！明手 ♠A 是你后面过桥收割梅花长套的唯一进手张。第 1 墩必须用南家 ♠K 吃进，立刻出 ♣7 逼出 ♣A！',
      },
      {
        trickNumber: 3,
        title: '过桥收割',
        guidance: '等对手拿到 ♣A 并回攻后，你用南家小黑桃 ♠4 送到明手保留的 ♠A，一举兑现明手剩余梅花！',
      },
    ],
    solutionSummary: '第 1 墩用南家 ♠K 吃，保留明手 ♠A 作进手张；先建梅花再过桥，轻松赢下 10 墩。',
  },
  {
    id: 'dec-04',
    theme: '飞牌',
    title: '向明手 ♦AQ 飞牌夺取第 9 墩',
    difficulty: '入门',
    deal: buildDeclarerDeal(4, {
      N: 'S:K74 H:A63 D:AQ62 C:853',
      S: 'S:AQ5 H:K84 D:854 C:AK92',
      W: 'S:J1093 H:Q1097 D:K93 C:Q7',
      E: 'S:862 H:J52 D:J107 C:J1064',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('S', 11),
    knownInfo: '3NT 目标 9 墩。西家首攻 ♠J。现成顶张共 8 墩（♠3 + ♥2 + ♦1 + ♣2），需要再找 1 墩！',
    problemStatement: '如何正确执行方块飞牌（从哪边出牌）来争取第 9 墩？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '确定飞牌方向',
        guidance: '手里吃进 ♠Q 或 ♠A 后，立刻从南家出小方块 ♦4 引向明手的 ♦AQ！西家出小你就放 ♦Q，若西家握有 ♦K 便能成功飞中！',
      },
    ],
    solutionSummary: '保持从弱边（南家）出小方块引向明手 ♦AQ，成功飞中西家 ♦K，顺利拿到 9 墩（甚至 10 墩）。',
  },
  {
    id: 'dec-05',
    theme: '清将',
    title: '4♠ 先清光对手将牌，保护梅花长套',
    difficulty: '入门',
    deal: buildDeclarerDeal(5, {
      N: 'S:QJ5 H:842 D:A63 C:AKQ4',
      S: 'S:AK984 H:A63 D:K74 C:72',
      W: 'S:1073 H:KQJ9 D:QJ9 C:983',
      E: 'S:62 H:1075 D:10852 C:J1065',
    }),
    contract: {
      level: 4,
      strain: 'S',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('H', 13),
    knownInfo: '4♠ 有将定约，目标 10 墩。西家首攻 ♥K。你手里有 2 个红桃输墩和 1 个方块输墩，明手有 4 张强梅花可以垫掉输张！',
    problemStatement: '拿到 ♥A 后，应该先去兑现明手梅花，还是先清光对手的将牌？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '先数外面几张将牌',
        guidance: '你 5 张 + 明手 3 张 = 8 张黑桃，外面有 5 张。先连拔 ♠A、♠K、♠Q 把外面 5 张将牌全部清光！',
      },
      {
        trickNumber: 5,
        title: '安全兑现梅花垫牌',
        guidance: '清光将牌后，再兑现明手 ♣AKQ，趁机把手里多余的红桃/方块输张垫掉，零风险超额成约！',
      },
    ],
    solutionSummary: '先连抽三轮黑桃清光对手将牌，再安心兑现明手 ♣AKQ 垫掉输张，轻松赢下 11 墩。',
  },
  {
    id: 'dec-06',
    theme: '将吃',
    title: '4♥ 先用明手将吃输张，再回来清将！',
    difficulty: '基础',
    deal: buildDeclarerDeal(6, {
      N: 'S:A4 H:Q85 D:A962 C:8753',
      S: 'S:8652 H:AKJ94 D:K4 C:A6',
      W: 'S:KQJ10 H:73 D:QJ107 C:QJ4',
      E: 'S:973 H:1062 D:853 C:K1092',
    }),
    contract: {
      level: 4,
      strain: 'H',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('S', 13),
    knownInfo: '4♥ 目标 10 墩（最多输 3 墩）。西家首攻 ♠K。数数南家输墩：黑桃 3 输墩 + 梅花 1 输墩 = 4 个输墩，多出 1 个！',
    problemStatement: '如果直接清光 3 轮红桃将牌，明手就没将牌帮你毙黑桃了！怎样保住 4♥？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '暂停清将！',
        guidance: '明手黑桃只有 ♠A4 双张！用 ♠A 吃进后，不要清光将牌，先送出一轮黑桃让明手变成黑桃缺门，然后用明手的将牌将吃你手里的黑桃输张！',
      },
      {
        trickNumber: 4,
        title: '完成将吃后清将',
        guidance: '明手成功将吃掉 1–2 个黑桃输墩后，再把外面剩余红桃清光，4♥ 稳稳完成！',
      },
    ],
    solutionSummary: '延后清将，先利用明手黑桃短套将吃南家的黑桃输张，消掉多余输墩后再清将成约。',
  },
  {
    id: 'dec-07',
    theme: '数输墩',
    title: '4♠ 逐门数输墩：用方块垫掉梅花输张',
    difficulty: '基础',
    deal: buildDeclarerDeal(7, {
      N: 'S:Q94 H:A63 D:AKQ5 C:852',
      S: 'S:AKJ85 H:K74 D:63 C:Q94',
      W: 'S:762 H:QJ108 D:J94 C:AK3',
      E: 'S:103 H:952 D:10872 C:J1076',
    }),
    contract: {
      level: 4,
      strain: 'S',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('H', 12),
    knownInfo: '4♠ 目标 10 墩。西家首攻 ♥Q。南家输墩：黑桃 0 + 红桃 1 + 方块 0 + 梅花 3 = 4 输墩，必须消掉 1 个！',
    problemStatement: '怎么赶在防守方打穿梅花前，利用明手的方块大牌消掉手里的梅花输张？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '清将后立刻垫梅花',
        guidance: '红桃赢进后先清光外面 5 张黑桃，然后连拔明手 ♦AKQ，把南家手里的 1 张梅花输张垫在 ♦Q 上！',
      },
    ],
    solutionSummary: '清将后用明手第三张大方块 ♦Q 垫掉手里一个梅花输张，只丢 2 梅花 + 1 红桃 = 10 墩成约。',
  },
  {
    id: 'dec-08',
    theme: '忍让',
    title: '3NT 忍让两轮切断防守方黑桃联络',
    difficulty: '进阶',
    deal: buildDeclarerDeal(8, {
      N: 'S:84 H:AK5 D:KQJ73 C:952',
      S: 'S:A62 H:Q84 D:954 C:AK83',
      W: 'S:QJ1075 H:J72 D:62 C:J74',
      E: 'S:K93 H:10963 D:A108 C:Q106',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('S', 7),
    knownInfo: '3NT 目标 9 墩。西家首攻 ♠7（很可能是 5 张长套）。你需要交出 ♦A 来建立 4 墩方块。',
    problemStatement: '如果你第 1 墩立刻用 ♠A 吃掉，东家拿到 ♦A 后还有黑桃回给西家！怎样用「忍让」化解危机？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '关键忍让！',
        guidance: '第 1 墩东家出 ♠K 时，南家故意跟小牌 ♠2 不吃！第 2 墩东家再出黑桃时继续忍让 ♠6，直到第 3 轮才用 ♠A 吃进！',
      },
      {
        trickNumber: 4,
        title: '切断桥梁后放心打方块',
        guidance: '此时东家手里已经一张黑桃都不剩了！你放心地打方块送出 ♦A，东家进手后无黑桃可回，3NT 稳稳打成！',
      },
    ],
    solutionSummary: '前两轮黑桃果断忍让抽干东家黑桃，第 3 轮 ♠A 吃进后再打方块，东家拿 ♦A 后无法联络西家，轻松赢 9 墩。',
  },
  {
    id: 'dec-09',
    theme: '安全打法',
    title: '4♥ 防范 4-1 将牌分布的安全打法',
    difficulty: '进阶',
    deal: buildDeclarerDeal(9, {
      N: 'S:AK5 H:J964 D:A73 C:852',
      S: 'S:Q74 H:AK852 D:K84 C:A6',
      W: 'S:J1093 H:Q1073 D:QJ9 C:Q7',
      E: 'S:862 H: D:10652 C:KJ10943',
    }),
    contract: {
      level: 4,
      strain: 'H',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('D', 12),
    knownInfo: '4♥ 目标 10 墩。联手有 9 张红桃将牌缺 ♥Q10，边花几乎全是赢墩（最多只丢 1 方块 + 1 梅花）。',
    problemStatement: '即使外面 4 张将牌全部集中在一家手里（4-0 分布），怎样保证只丢 1 墩将牌、绝不宕约？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '先出将牌 A 探明分布',
        guidance: '赢进首攻后先出南家 ♥A（或 ♥K），发现东家居然红桃缺门！西家握有 ♥Q1073 四张。此时仍可用明手 ♥J9 配合南家反复控制，只丢 1 墩将牌稳成 4♥！',
      },
    ],
    solutionSummary: '赢进首攻后先拔一张顶张红桃发现东家缺门，随后小心处理将牌与边花，最多只丢 1 将 + 1 方块 + 1 梅花，稳稳完成 4♥。',
  },
  {
    id: 'dec-10',
    theme: '推断分布',
    title: '根据西家争叫 1♠，精准定位 ♥K 完成 3NT',
    difficulty: '进阶',
    deal: buildDeclarerDeal(10, {
      N: 'S:A85 H:AQ74 D:K94 C:852',
      S: 'S:K74 H:J93 D:AQ62 C:AK4',
      W: 'S:QJ1096 H:K85 D:J83 C:Q7',
      E: 'S:32 H:1062 D:1075 C:J10963',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    },
    openingLead: makeCard('S', 12),
    knownInfo: '叫牌中南家开叫 1♦，西家曾积极争叫 1♠，北家加叫至 3NT。西家首攻 ♠Q。你现成有 8 墩，需要再赚 1–2 墩。',
    problemStatement: '结合西家争叫 1♠ 暴露的大牌集中线索，你应该怎样打红桃？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '读懂西家争叫线索',
        guidance: '西家敢一阶争叫 1♠，剩余大牌（尤其是 ♥K）极大概率就在西家手里！赢进黑桃后，果断从南家出 ♥J（或小牌）向明手 ♥AQ 飞牌！',
      },
    ],
    solutionSummary: '利用西家争叫线索判断 ♥K 在西家，从南家出红桃向明手 ♥AQ 飞中，稳拿 10 墩以上。',
  },
  {
    id: 'dec-11',
    theme: '飞牌',
    title: '4♠ 双重机会：先试方块长套，不成再飞红桃',
    difficulty: '进阶',
    deal: buildDeclarerDeal(11, {
      N: 'S:QJ6 H:AQ5 D:AK962 C:74',
      S: 'S:AK974 H:842 D:743 C:A5',
      W: 'S:1082 H:K973 D:QJ8 C:KQ8',
      E: 'S:53 H:J106 D:105 C:J109632',
    }),
    contract: {
      level: 4,
      strain: 'S',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('C', 13),
    knownInfo: '4♠ 目标 10 墩。西家首攻 ♣K。你有 1 梅花输墩，还需要避免丢掉 3 个边花输墩（红桃 2 个、方块 1 个）。',
    problemStatement: '清将后你既可以建立明手方块长套垫红桃，也可以飞红桃 ♥K。应该按什么顺序组合这两种机会？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '组合机会胜率倍增！',
        guidance: '吃进 ♣A 清光将牌后，先打 ♦A、♦K 再送一轮方块（若外面 3-2 分布，明手第 4、5 张方块全成大牌，根本不用赌飞牌！）；万一方块 4-1，再回头飞 ♥Q！',
      },
    ],
    solutionSummary: '清将后先建立明手方块（本副正好 3-2 分布！），用明手赢张方块垫掉红桃输张，甚至还能顺手飞红桃拿超墩。',
  },
  {
    id: 'dec-12',
    theme: '处理进手张',
    title: '4♥ 先解锁高张，保证回手兑现赢墩',
    difficulty: '基础',
    deal: buildDeclarerDeal(12, {
      N: 'S:AQ4 H:K85 D:KQJ74 C:63',
      S: 'S:852 H:AQJ96 D:A2 C:A94',
      W: 'S:KJ107 H:743 D:1098 C:KQJ',
      E: 'S:963 H:102 D:653 C:108752',
    }),
    contract: {
      level: 4,
      strain: 'H',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 10,
    },
    openingLead: makeCard('C', 13),
    knownInfo: '4♥ 目标 10 墩。西家首攻 ♣K。明手有 ♦KQJ74 长套，你手里有 ♦A2 挡在前面！',
    problemStatement: '怎样避免手里 ♦A 把明手 ♦KQJ 堵死，确保顺利过桥到明手收割方块垫掉黑桃和梅花输张？',
    checkpoints: [
      {
        trickNumber: 1,
        title: '先解锁 ♦A，再借将牌 ♥K 过桥！',
        guidance: '♣A 赢进后，先拔掉手里挡路的 ♦A，再出小方块到明手，或者用手里红桃将牌过桥到明手的 ♥K！千万别一上来就用 ♥K 清将把明手的桥用光。',
      },
    ],
    solutionSummary: '先兑现南家 ♦A 解锁，保留明手 ♥K 作为进手张，清完将牌过桥到明手连收方块垫掉所有输张，豪取 12 墩！',
  },
];
