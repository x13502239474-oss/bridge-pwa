export interface BiddingRuleSection {
  id: string;
  title: string;
  summary: string;
  rules: { condition: string; bid: string; note: string }[];
}

export const BIDDING_SYSTEM_DISCLAIMER =
  '本学院第一版采用一套简洁、前后一致的「自然叫牌入门体系」（五张高花 + 12–14点弱无将 1NT）。请注意：桥牌世界存在多种叫牌体系（如美国标准 15–17 1NT、精准制 1♣ 强开叫等），叫牌约定属于搭档间事先商定的语言，并非全人类唯一强制规则。本应用内的课程、练习与 AI 均严格统一使用本体系。';

export const BIDDING_SYSTEM_SECTIONS: readonly BiddingRuleSection[] = [
  {
    id: 'opening',
    title: '一、一阶与无将开叫（无先前叫品）',
    summary: '常规开叫门槛为 12 个高张点（HCP）；弱牌优先选择 Pass。',
    rules: [
      { condition: '0–11 点（常规牌型）', bid: 'Pass', note: '不贸然开叫，把决定权留给搭档。' },
      {
        condition: '12–14 点、均型（4333/4432/5332）且无 5 张高花',
        bid: '1NT',
        note: '最精准描述点力与均型牌型，方便搭档直接测算成局。',
      },
      {
        condition: '12–21 点、持有 5 张以上黑桃或红桃',
        bid: '1♠ / 1♥',
        note: '五张高花原则：开叫较长高花；两门 5-5 高花时先叫 1♠。',
      },
      {
        condition: '12–21 点、无 5 张高花、不在 12–14 点 1NT 区间',
        bid: '1♦ / 1♣',
        note: '开叫较长低花；两门 4-4 低花开叫 1♦，3-3 低花开叫 1♣。',
      },
      { condition: '20–21 点均型', bid: '2NT', note: '直接表达强均型牌力，搭档 5+ 点即可进局。' },
      {
        condition: '6–10 点、优质 6 张或 7 张单套（进阶）',
        bid: '2♦/2♥/2♠ 或 3阶',
        note: '阻击叫，压缩对手交流空间（初级阶段可先保守 Pass）。',
      },
    ],
  },
  {
    id: 'response-1nt',
    title: '二、对搭档 1NT（12–14点均型）的应叫',
    summary: '搭档点力已被锁死在 12–14 点，只需相加判断联手是否到达 25 点成局线。',
    rules: [
      { condition: '0–10 点均型', bid: 'Pass', note: '联手最多 24 点，停在 1NT 最安全。' },
      { condition: '0–10 点且有 5+ 张长套（非梅花）', bid: '2♦ / 2♥ / 2♠', note: '自然逃叫停在二阶有将（入门简化规则）。' },
      { condition: '11–12 点均型', bid: '2NT', note: '邀局：开叫人 14 点高限进 3NT，12–13 点停叫。' },
      { condition: '13–19 点均型', bid: '3NT', note: '联手 25+ 点，直接进无将成局。' },
      { condition: '13+ 点且有 6+ 张高花', bid: '4♥ / 4♠', note: '确保至少 8 张高花配合且够成局。' },
      { condition: '20+ 点均型', bid: '6NT', note: '联手 32+ 点，直接冲小满贯。' },
    ],
  },
  {
    id: 'response-major',
    title: '三、对搭档 1♥ / 1♠ 开叫（5+张高花）的应叫',
    summary: '核心第一问：我有没有 3 张支持组成 8 张高花配合？',
    rules: [
      { condition: '0–5 点', bid: 'Pass', note: '实力不足，不勉强应叫。' },
      { condition: '6–9 点 + 3 张以上支持', bid: '2♥ / 2♠', note: '简单加叫，表达配合与低限应叫。' },
      { condition: '10–12 点 + 3 张以上支持', bid: '3♥ / 3♠', note: '跳加叫邀局，邀请开叫人非低限进 4 阶。' },
      { condition: '13+ 点 + 3 张以上支持', bid: '4♥ / 4♠', note: '直接成局。' },
      { condition: '6+ 点、无红桃支持但有 4+ 张黑桃（对 1♥）', bid: '1♠', note: '一阶新花逼叫一轮，寻找 4-4 黑桃配合。' },
      { condition: '6–9 点、无支持且无一阶新花', bid: '1NT', note: '报点过渡，否认 3 张高花支持。' },
      { condition: '10+ 点、无支持、有 4+ 张新花', bid: '2♣ / 2♦ / 2♥', note: '二阶新花承诺 10+ 点并逼叫一轮。' },
    ],
  },
  {
    id: 'response-minor',
    title: '四、对搭档 1♣ / 1♦ 开叫的应叫',
    summary: '优先在一阶亮出 4 张以上高花（两门 4-4 高花时先叫 1♥）。',
    rules: [
      { condition: '0–5 点', bid: 'Pass', note: '弱牌停叫。' },
      { condition: '6+ 点 + 4 张以上红桃或黑桃', bid: '1♥ / 1♠', note: '一阶新花逼叫一轮，4-4 先叫 1♥，5-5 先叫 1♠。' },
      { condition: '6–10 点、无 4 张高花', bid: '1NT（或 2♣/2♦）', note: '无高花可亮时自然描述牌力。' },
      { condition: '11–12 点均型、无 4 张高花', bid: '2NT', note: '邀局。' },
      { condition: '13–15 点均型、无 4 张高花', bid: '3NT', note: '联手 25+ 点直叫无将成局。' },
    ],
  },
  {
    id: 'rebid-game',
    title: '五、开叫人再叫与联手成局标尺',
    summary: '联手约 25 点打 3NT / 4♥ / 4♠，约 28–29 点打 5♣ / 5♦，约 32–33 点打小满贯。',
    rules: [
      { condition: '开叫人低限（12–14/15 点）', bid: '平阶再叫或 Pass', note: '如 15–17 点均型在开叫低花后再叫 1NT；低限不乱跳叫。' },
      { condition: '开叫人中限（16–17 点）', bid: '邀请叫（如 3M / 跳重叫）', note: '询问搭档是否处于高限。' },
      { condition: '开叫人高限（18–21 点）', bid: '直接进局或跳叫 2NT', note: '主动把联手带向成局定约。' },
    ],
  },
];
