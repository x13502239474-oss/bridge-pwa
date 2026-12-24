import { PHASE1_LESSONS } from './phase1';
import { PHASE2_LESSONS } from './phase2';
import { PHASE3_LESSONS } from './phase3';
import { PHASE4_LESSONS } from './phase4';
import { PHASE5_LESSONS } from './phase5';
import { PHASE6_LESSONS } from './phase6';
import { Lesson } from './types';

export * from './types';

export const ALL_LESSONS: readonly Lesson[] = [
  ...PHASE1_LESSONS,
  ...PHASE2_LESSONS,
  ...PHASE3_LESSONS,
  ...PHASE4_LESSONS,
  ...PHASE5_LESSONS,
  ...PHASE6_LESSONS,
];

export function findLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getNextLesson(currentId: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.id === currentId);
  if (idx < 0 || idx + 1 >= ALL_LESSONS.length) return undefined;
  return ALL_LESSONS[idx + 1];
}
