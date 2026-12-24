import { Call, Seat, Strain, Suit } from '../../engine';

export type LessonDemoConfig =
  | {
      type: 'trick-walkthrough';
      title: string;
      strain: Strain;
      plays: { seat: Seat; cardCode: string; note: string }[];
      conclusion: string;
    }
  | {
      type: 'hcp-calculator';
      title: string;
      handSpec: string;
      prompt: string;
    }
  | {
      type: 'shape-analyzer';
      title: string;
      presets: { label: string; handSpec: string; note: string }[];
    }
  | {
      type: 'bidding-board';
      title: string;
      dealer: Seat;
      initialCalls: string[];
      handSpec?: string;
      prompt: string;
      explanations: Record<string, string>;
    }
  | {
      type: 'winner-loser-board';
      title: string;
      contractLabel: string;
      strain: Strain;
      declarerHandSpec: string;
      dummyHandSpec: string;
      mode: 'winners' | 'losers';
      targetCount: number;
      solutionCardIds: string[];
      explanation: string;
    };

export interface LessonPracticeQuestion {
  prompt: string;
  handSpec?: string;
  auctionPreview?: { dealer: Seat; calls: string[] };
  options: { id: string; label: string; call?: Call }[];
  correctOptionId: string;
  acceptableOptionIds?: string[];
  explanation: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
}

export interface Lesson {
  id: string;
  number: number;
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  phaseTitle: string;
  title: string;
  subtitle: string;
  durationMin: number;
  keyTermIds: string[];
  sections: LessonSection[];
  demo: LessonDemoConfig;
  practice: LessonPracticeQuestion;
  commonMistakes: { wrong: string; fix: string }[];
  summary: string[];
}

export const PHASE_META: readonly {
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  desc: string;
}[] = [
  { phase: 1, title: '第一阶段：认识桥牌', desc: '从零认识 52 张牌、座位搭档、跟牌与赢墩规则' },
  { phase: 2, title: '第二阶段：理解定约与叫牌', desc: '掌握定约目标、叫牌顺序、高张点 HCP 与牌型识别' },
  { phase: 3, title: '第三阶段：自然叫牌法入门', desc: '完整学会开叫、应叫、再叫、成局满贯与加倍' },
  { phase: 4, title: '第四阶段：做庄入门', desc: '学会摊牌计划、数赢墩输墩、建长套、飞牌与将吃' },
  { phase: 5, title: '第五阶段：防守入门', desc: '掌握首攻原则、二家低三家高与防守搭档配合' },
  { phase: 6, title: '第六阶段：进阶策略', desc: '记牌数点、忍让安全打法、将牌控制、阻击与约定叫入门' },
];

export type SuitCheck = Suit;
