import { createFixedDeal, Deal } from '../../engine';

export interface TutorialDealPreset {
  id: string;
  title: string;
  subtitle: string;
  focusGoal: string;
  deal: Deal;
}

export const TUTORIAL_DEALS: readonly TutorialDealPreset[] = [
  {
    id: 'tut-1nt',
    title: '教学局 1：人生第一副 1NT 开叫与无将做庄',
    subtitle: '你拿到 13 点均型牌，练习开叫 1NT，与北家联手冲上 3NT 并建立方块长套！',
    focusGoal: '叫牌目标：1NT → 3NT；打牌目标：数清顶张后先逼出 ♦A，建立方块赢墩。',
    deal: createFixedDeal(
      1,
      {
        S: 'S:AK84 H:QJ7 D:K95 C:862',
        N: 'S:Q62 H:A84 D:AQJ73 C:K5',
        W: 'S:J1093 H:K952 D:84 C:Q104',
        E: 'S:75 H:1063 D:1062 C:AJ973',
      },
      { dealer: 'S', vulnerability: 'NONE' }
    ),
  },
  {
    id: 'tut-4s',
    title: '教学局 2：五张高花配合，联手主打 4♠',
    subtitle: '南家 5 张黑桃开叫 1♠，北家 4 张支持配合！体验清将与有将定约计分。',
    focusGoal: '叫牌目标：1♠ → 4♠；打牌目标：首攻后先清光外面 4 张黑桃将牌，再兑现边花大牌。',
    deal: createFixedDeal(
      2,
      {
        S: 'S:AK964 H:A85 D:K74 C:82',
        N: 'S:QJ82 H:K74 D:A95 C:K63',
        W: 'S:107 H:QJ106 D:QJ8 C:QJ104',
        E: 'S:53 H:932 D:10632 C:A975',
      },
      { dealer: 'S', vulnerability: 'NS' }
    ),
  },
  {
    id: 'tut-finesse',
    title: '教学局 3：无将飞牌实战',
    subtitle: '联手 26 点进入 3NT，通过观察明手 ♥AQ 完成关键飞牌！',
    focusGoal: '叫牌目标：找到 3NT；打牌目标：从南家出小红桃引向明手 ♥AQ 争取额外赢墩。',
    deal: createFixedDeal(
      3,
      {
        S: 'S:KQ7 H:852 D:AK94 C:A83',
        N: 'S:A64 H:AQ63 D:Q85 C:J74',
        W: 'S:J1095 H:K107 D:J72 C:KQ6',
        E: 'S:832 H:J94 D:1063 C:10952',
      },
      { dealer: 'S', vulnerability: 'EW' }
    ),
  },
  {
    id: 'tut-defense',
    title: '教学局 4：体验合作防守',
    subtitle: '对手东西方牌力很强将抢到定约，你和北家联手运用连续大牌首攻与二家低、三家高进行防守！',
    focusGoal: '叫牌目标：弱牌不乱叫；打牌目标：用好首攻与防守配合尽量击宕对手。',
    deal: createFixedDeal(
      4,
      {
        S: 'S:75 H:KQJ8 D:A64 C:9852',
        N: 'S:984 H:A73 D:9853 C:Q74',
        W: 'S:AKQ62 H:642 D:KQJ C:K6',
        E: 'S:J103 H:1095 D:1072 C:AJ103',
      },
      { dealer: 'W', vulnerability: 'BOTH' }
    ),
  },
];
