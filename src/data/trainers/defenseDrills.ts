import { Contract, createFixedDeal, Deal, Seat, Card, makeCard } from '../../engine';

export interface DefenseDrill {
  id: string;
  theme:
    | '无将首攻'
    | '有将首攻'
    | '第二家出牌'
    | '第三家出牌'
    | '观察明手'
    | '推断庄家'
    | '搭档信号'
    | '建立防守赢墩'
    | '防垫输张';
  title: string;
  difficulty: '入门' | '基础' | '进阶';
  deal: Deal;
  contract: Contract;
  /** The defender seat controlled by the user (always S so user sees bottom hand naturally!) */
  userSeat: Seat;
  /** Pre-played cards before user's first decision (empty if user is opening leader) */
  prefillPlays: { seat: Seat; card: Card }[];
  auctionSummary: string;
  scenarioPrompt: string;
  recommendedCard: Card;
  acceptableCards?: Card[];
  explanation: string;
}

function buildDefenseDeal(
  boardNumber: number,
  hands: { N: string; E: string; S: string; W: string }
): Deal {
  return createFixedDeal(boardNumber, hands, { dealer: 'E', vulnerability: 'NONE' });
}

/**
 * In all 10 defense drills, the user sits South (S) defending against East (E) or West (W) declarer!
 * During the drill, ONLY South's own hand + legally revealed Dummy (after opening lead) + played cards are visible.
 * Full 4-hand post-mortem unlocks only AFTER the user submits/completes the defense play!
 */
export const DEFENSE_DRILLS: readonly DefenseDrill[] = [
  {
    id: 'def-01',
    theme: '无将首攻',
    title: '对抗 3NT：从 5 张长套长四首攻',
    difficulty: '入门',
    deal: buildDefenseDeal(1, {
      N: 'S:Q74 H:962 D:K1083 C:954',
      E: 'S:AJ6 H:AQ8 D:A94 C:J873',
      S: 'S:K10852 H:74 D:Q62 C:K62',
      W: 'S:93 H:KJ1053 D:J75 C:AQ10',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'S',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [],
    auctionSummary: '西家开叫 1♥，东家应叫 2NT，西家叫 3NT（西家坐庄，东家明手，轮到南家首攻）。',
    scenarioPrompt: '对手主打 3NT。此时明手尚未摊牌，按无将首攻原则，你应该首攻哪一张牌？',
    recommendedCard: makeCard('S', 5),
    acceptableCards: [makeCard('S', 2)],
    explanation: '对抗无将优先攻自己最长的非对手叫过花色（5 张黑桃 ♠K10852）。按长四首攻原则攻出第 4 张 ♠5，既保护大牌又帮北家搭档迅速识别你的黑桃长套！',
  },
  {
    id: 'def-02',
    theme: '有将首攻',
    title: '对抗 4♠：连续大牌顶端安全首攻',
    difficulty: '入门',
    deal: buildDefenseDeal(2, {
      N: 'S:85 H:A96 D:10964 C:Q873',
      E: 'S:J96 H:742 D:KQJ3 C:K54',
      S: 'S:74 H:KQJ8 D:A752 C:J62',
      W: 'S:AKQ1032 H:1053 D:8 C:A109',
    }),
    contract: {
      level: 4,
      strain: 'S',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'S',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 10,
    },
    userSeat: 'S',
    prefillPlays: [],
    auctionSummary: '西家开叫 1♠，东家加叫 2♠，西家直叫 4♠（西家坐庄，轮到南家首攻）。',
    scenarioPrompt: '对抗 4♠ 有将定约，手里既有孤立 ♦A 又有连续大牌 ♥KQJ8。哪张首攻最稳妥强力？',
    recommendedCard: makeCard('H', 13),
    explanation: '从三连大牌 ♥KQJ 顶端首攻 ♥K 既安全又能立刻打通红桃赢墩！千万不要先拔孤立的 ♦A（会把东家 ♦KQJ 全送成大牌）。',
  },
  {
    id: 'def-03',
    theme: '第二家出牌',
    title: '二家出小：守住 ♦A 不被庄家白占便宜',
    difficulty: '入门',
    deal: buildDefenseDeal(3, {
      N: 'S:Q74 H:K85 D:K93 C:K754',
      W: 'S:KJ8 H:A73 D:QJ64 C:Q82',
      S: 'S:952 H:964 D:A852 C:963',
      E: 'S:A1063 H:QJ102 D:107 C:AJ10',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'E',
      dummy: 'W',
      openingLeader: 'S',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'S', card: makeCard('C', 3) },
      { seat: 'W', card: makeCard('C', 2) },
      { seat: 'N', card: makeCard('C', 13) },
      { seat: 'E', card: makeCard('C', 14) },
      { seat: 'E', card: makeCard('D', 7) },
    ],
    auctionSummary: '东家主打 3NT（西家明手）。第 1 墩庄家 ♣A 吃进后，第 2 墩从手里引出小方块 ♦7 攻向明手西家 ♦QJ64！',
    scenarioPrompt: '你坐第二家持有 ♦A852，看到明手有 ♦QJ64，此时应该跳出 ♦A 还是跟小牌？',
    recommendedCard: makeCard('D', 2),
    acceptableCards: [makeCard('D', 5)],
    explanation: '经典“二家出小”！如果你跳出 ♦A，明手的 ♦Q 和 ♦J 立刻全成赢墩；你稳稳跟出 ♦2，搭档北家的 ♦K 就能精准吃掉明手的 ♦Q，把庄家的方块彻底锁死！',
  },
  {
    id: 'def-04',
    theme: '第三家出牌',
    title: '三家出高：连续等值大牌 ♥KQ 出较低的 ♥Q',
    difficulty: '入门',
    deal: buildDefenseDeal(4, {
      N: 'S:Q96 H:J1074 D:A85 C:962',
      E: 'S:K84 H:652 D:KQ73 C:QJ4',
      S: 'S:752 H:KQ8 D:962 C:K853',
      W: 'S:AJ103 H:A93 D:J104 C:A107',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('H', 4) },
      { seat: 'E', card: makeCard('H', 2) },
    ],
    auctionSummary: '西家主打 3NT。搭档北家首攻 ♥4，明手东家跟出 ♥2，轮到你坐第三家！',
    scenarioPrompt: '你持有 ♥KQ8，作为第三家应该跟出哪张红桃？',
    recommendedCard: makeCard('H', 12),
    acceptableCards: [makeCard('H', 13)],
    explanation: '第三家出高争墩！持有连续等值大牌 ♥KQ 时出较低那张 ♥Q：既能迫使庄家交出 ♥A，又向北家明确传递“♥K 在我手里”的精准信号。',
  },
  {
    id: 'def-05',
    theme: '观察明手',
    title: '读明手长套威胁：果断转攻抢兑现黑桃！',
    difficulty: '基础',
    deal: buildDefenseDeal(5, {
      N: 'S:A96 H:853 D:1094 C:9752',
      E: 'S:74 H:K74 D:AKQJ8 C:843',
      S: 'S:KQJ5 H:A962 D:762 C:J6',
      W: 'S:10832 H:QJ10 D:53 C:AKQ10',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('H', 3) },
      { seat: 'E', card: makeCard('H', 4) },
      { seat: 'S', card: makeCard('H', 14) },
      { seat: 'W', card: makeCard('H', 10) },
    ],
    auctionSummary: '西家主打 3NT。北家首攻 ♥3，你用 ♥A 吃进第 1 墩！现在明手已摊开：东家有一套可怕的 ♦AKQJ8，而黑桃只有 ♠74 两张小牌！',
    scenarioPrompt: '你已经赢下第 1 墩 ♥A。看见明手 5 张大红砖随时要收割，下一步应该继续回红桃，还是立刻转攻黑桃？',
    recommendedCard: makeCard('S', 13),
    explanation: '一旦让庄家进手，明手 5 墩方块加上红桃梅花定约就稳成了！看到明手黑桃仅有 ♠74，必须立刻转攻 ♠K 穿攻黑桃——只要搭档有 ♠A，南北方就能连拿 4 黑桃 + 1 红桃直接击宕 3NT！',
  },
  {
    id: 'def-06',
    theme: '搭档信号',
    title: '大牌欢迎信号：垫出 ♣9 鼓励搭档续攻梅花',
    difficulty: '基础',
    deal: buildDefenseDeal(6, {
      N: 'S:964 H:853 D:J84 C:KQ107',
      E: 'S:KJ8 H:Q94 D:AK72 C:652',
      S: 'S:752 H:762 D:Q953 C:A94',
      W: 'S:AQ103 H:AKJ10 D:106 C:J83',
    }),
    contract: {
      level: 4,
      strain: 'H',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 10,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('C', 13) },
      { seat: 'E', card: makeCard('C', 2) },
    ],
    auctionSummary: '西家主打 4♥。搭档北家首攻 ♣K（通常来自 KQ），明手跟出 ♣2。你持有 ♣A94。',
    scenarioPrompt: '搭档的 ♣K 已经稳赢本墩（除非庄家缺门），你既不想用 ♣A 盖搭档，又想告诉搭档“我有 ♣A，请继续攻梅花”！应该跟哪张？',
    recommendedCard: makeCard('C', 9),
    explanation: '在“大牌欢迎”态度信号下，保留 ♣A 并跟出较大的小牌 ♣9，明确鼓励北家继续攻梅花，让南北方顺利兑现三墩梅花！',
  },
  {
    id: 'def-07',
    theme: '防垫输张',
    title: '抢兑现梅花大牌，防止庄家在方块上垫掉输张',
    difficulty: '基础',
    deal: buildDefenseDeal(7, {
      N: 'S:74 H:963 D:9652 C:A954',
      E: 'S:KQ8 H:J74 D:AKQ7 C:862',
      S: 'S:952 H:A852 D:J84 C:KQ3',
      W: 'S:AJ1063 H:KQ10 D:103 C:J107',
    }),
    contract: {
      level: 4,
      strain: 'S',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 10,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('H', 3) },
      { seat: 'E', card: makeCard('H', 4) },
      { seat: 'S', card: makeCard('H', 14) },
      { seat: 'W', card: makeCard('H', 10) },
    ],
    auctionSummary: '西家主打 4♠。北家首攻 ♥3，你用 ♥A 吃进！观察明手：东家有 ♦AKQ7，庄家极可能用第三张方块垫掉手里输张！',
    scenarioPrompt: '现在轮到你出牌，你手里有 ♣KQ3。怎样防止庄家的梅花输张逃跑？',
    recommendedCard: makeCard('C', 13),
    explanation: '明手 ♦AKQ 随时可以帮庄家垫牌！必须趁手里握有出牌权，果断先攻出 ♣K（找搭档的 ♣A），抢在庄家清将垫牌之前把两墩梅花稳稳落袋！',
  },
  {
    id: 'def-08',
    theme: '建立防守赢墩',
    title: '顶掉明手 ♦A，替搭档建立方块长套',
    difficulty: '基础',
    deal: buildDefenseDeal(8, {
      N: 'S:852 H:974 D:KQJ95 C:63',
      E: 'S:AQ4 H:K85 D:A62 C:Q954',
      S: 'S:J96 H:J62 D:1074 C:K872',
      W: 'S:K1073 H:AQ103 D:83 C:AJ10',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('D', 13) },
      { seat: 'E', card: makeCard('D', 2) },
      { seat: 'S', card: makeCard('D', 10) },
      { seat: 'W', card: makeCard('D', 3) },
      { seat: 'N', card: makeCard('D', 12) },
      { seat: 'E', card: makeCard('D', 14) },
      { seat: 'S', card: makeCard('D', 4) },
      { seat: 'W', card: makeCard('D', 8) },
      { seat: 'E', card: makeCard('C', 4) },
      { seat: 'S', card: makeCard('C', 13) },
      { seat: 'W', card: makeCard('C', 10) },
      { seat: 'N', card: makeCard('C', 3) },
    ],
    auctionSummary: '西家主打 3NT。北家连攻 ♦K、♦Q 打掉了东家 ♦A，庄家随后飞梅花被你 ♣K 吃进！',
    scenarioPrompt: '你刚用 ♣K 夺回出牌权！北家手里还握着一串已经大起来的方块赢张，现在你应该立刻回攻哪一张？',
    recommendedCard: makeCard('D', 7),
    explanation: '立刻回攻你手里剩下的 ♦7 送搭档北家进手！北家的 ♦J95 三张方块全部成大牌，直接击宕 3NT！',
  },
  {
    id: 'def-09',
    theme: '推断庄家',
    title: '结合 1NT 叫牌数点：把缺失大牌锁定给搭档',
    difficulty: '进阶',
    deal: buildDefenseDeal(9, {
      N: 'S:K95 H:A84 D:10762 C:853',
      E: 'S:Q74 H:QJ9 D:AK84 C:962',
      S: 'S:J862 H:K75 D:Q95 C:KJ4',
      W: 'S:A103 H:10632 D:J3 C:AQ107',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('D', 2) },
      { seat: 'E', card: makeCard('D', 4) },
      { seat: 'S', card: makeCard('D', 12) },
      { seat: 'W', card: makeCard('D', 3) },
    ],
    auctionSummary: '西家开叫 1NT（12–14点），东家叫 3NT（明手 12 点）。你有 10 点，北家约 4–6 点！第 1 墩北家首攻 ♦2，东家放小，你 ♦Q 居然赢进！',
    scenarioPrompt: '推算可知西家持 12–14 点、梅花强而黑桃或红桃有漏洞；北家手握 ♦1076 与一张大牌。此时安全继续打穿哪门最合理？',
    recommendedCard: makeCard('D', 9),
    acceptableCards: [makeCard('H', 5), makeCard('S', 2)],
    explanation: '既然搭档首攻 ♦2 且你的 ♦Q 轻松赢进，继续回攻 ♦9 既最安全又不帮庄家白建红桃/梅花，同时保持对庄家的压迫！',
  },
  {
    id: 'def-10',
    theme: '第二家出牌',
    title: '以大盖大：二家拿 ♥K 盖打明手 ♥Q！',
    difficulty: '进阶',
    deal: buildDefenseDeal(10, {
      N: 'S:974 H:J1082 D:Q94 C:863',
      E: 'S:AK5 H:Q74 D:A852 C:J74',
      S: 'S:862 H:K63 D:K73 C:Q952',
      W: 'S:QJ103 H:A95 D:J106 C:AK10',
    }),
    contract: {
      level: 3,
      strain: 'NT',
      declarer: 'W',
      dummy: 'E',
      openingLeader: 'N',
      partnership: 'EW',
      doubled: 'NONE',
      targetTricks: 9,
    },
    userSeat: 'S',
    prefillPlays: [
      { seat: 'N', card: makeCard('S', 4) },
      { seat: 'E', card: makeCard('S', 14) },
      { seat: 'S', card: makeCard('S', 2) },
      { seat: 'W', card: makeCard('S', 3) },
      { seat: 'E', card: makeCard('H', 12) },
    ],
    auctionSummary: '西家主打 3NT。庄家在明手用 ♠A 吃进后，立刻从明手引出 ♥Q 试图直接飞红桃！',
    scenarioPrompt: '明手直接引出大牌 ♥Q！你坐第二家持有 ♥K63，这时不能死守“二家出小”——应该怎么应对？',
    recommendedCard: makeCard('H', 13),
    explanation: '大牌盖大牌（Cover an honor with an honor）！用 ♥K 盖掉明手的 ♥Q，逼出庄家的 ♥A 后，搭档北家的 ♥J108 立刻升格为防守赢张！如果出小，庄家就会白白飞中。',
  },
];
