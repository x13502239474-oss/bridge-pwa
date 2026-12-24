import { AiDifficulty } from '../ai';
import { clearAllGameRecords, listGameRecords, SavedGameRecord, saveGameRecord } from './db';

export interface UserSettings {
  showEnglishTerms: boolean;
  singleTapPlay: boolean;
  aiSpeed: 'slow' | 'normal' | 'fast';
  defaultDifficulty: AiDifficulty;
  sortAlternatingColors: boolean;
}

export interface DrillCategoryStat {
  attempted: number;
  correct: number;
}

export interface LearningProgress {
  version: number;
  completedLessonIds: string[];
  lastLessonId: string | null;
  bidding: {
    attempted: number;
    correct: number;
    mistakeIds: string[];
    bookmarkIds: string[];
    byCategory: Record<string, DrillCategoryStat>;
  };
  declarer: {
    completedIds: string[];
    attempted: number;
    succeeded: number;
  };
  defense: {
    completedIds: string[];
    attempted: number;
    succeeded: number;
  };
  gamesCompleted: number;
  nextBoardNumber: number;
  settings: UserSettings;
  updatedAt: string;
}

export const PROGRESS_STORAGE_KEY = 'bridge_academy_progress_v1';

export function createDefaultProgress(): LearningProgress {
  return {
    version: 1,
    completedLessonIds: [],
    lastLessonId: null,
    bidding: {
      attempted: 0,
      correct: 0,
      mistakeIds: [],
      bookmarkIds: [],
      byCategory: {},
    },
    declarer: {
      completedIds: [],
      attempted: 0,
      succeeded: 0,
    },
    defense: {
      completedIds: [],
      attempted: 0,
      succeeded: 0,
    },
    gamesCompleted: 0,
    nextBoardNumber: 1,
    settings: {
      showEnglishTerms: true,
      singleTapPlay: false,
      aiSpeed: 'normal',
      defaultDifficulty: 2,
      sortAlternatingColors: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

let memoryFallback: LearningProgress | null = null;

export function loadProgress(): LearningProgress {
  if (typeof localStorage === 'undefined') {
    if (!memoryFallback) memoryFallback = createDefaultProgress();
    return memoryFallback;
  }
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    const defaults = createDefaultProgress();
    return {
      ...defaults,
      ...parsed,
      bidding: { ...defaults.bidding, ...(parsed.bidding ?? {}) },
      declarer: { ...defaults.declarer, ...(parsed.declarer ?? {}) },
      defense: { ...defaults.defense, ...(parsed.defense ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: LearningProgress): LearningProgress {
  const next: LearningProgress = {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
  if (typeof localStorage === 'undefined') {
    memoryFallback = next;
    return next;
  }
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function markLessonCompleted(lessonId: string): LearningProgress {
  const curr = loadProgress();
  const completed = curr.completedLessonIds.includes(lessonId)
    ? curr.completedLessonIds
    : [...curr.completedLessonIds, lessonId];
  return saveProgress({
    ...curr,
    completedLessonIds: completed,
    lastLessonId: lessonId,
  });
}

export function setLastVisitedLesson(lessonId: string): LearningProgress {
  const curr = loadProgress();
  return saveProgress({ ...curr, lastLessonId: lessonId });
}

export function recordBiddingResult(
  drillId: string,
  category: string,
  isCorrect: boolean
): LearningProgress {
  const curr = loadProgress();
  const prevCat = curr.bidding.byCategory[category] ?? { attempted: 0, correct: 0 };
  const mistakeIds = isCorrect
    ? curr.bidding.mistakeIds.filter((id) => id !== drillId)
    : curr.bidding.mistakeIds.includes(drillId)
      ? curr.bidding.mistakeIds
      : [...curr.bidding.mistakeIds, drillId];

  return saveProgress({
    ...curr,
    bidding: {
      ...curr.bidding,
      attempted: curr.bidding.attempted + 1,
      correct: curr.bidding.correct + (isCorrect ? 1 : 0),
      mistakeIds,
      byCategory: {
        ...curr.bidding.byCategory,
        [category]: {
          attempted: prevCat.attempted + 1,
          correct: prevCat.correct + (isCorrect ? 1 : 0),
        },
      },
    },
  });
}

export function toggleBiddingBookmark(drillId: string): LearningProgress {
  const curr = loadProgress();
  const exists = curr.bidding.bookmarkIds.includes(drillId);
  const bookmarkIds = exists
    ? curr.bidding.bookmarkIds.filter((id) => id !== drillId)
    : [...curr.bidding.bookmarkIds, drillId];
  return saveProgress({
    ...curr,
    bidding: { ...curr.bidding, bookmarkIds },
  });
}

export function recordDeclarerResult(drillId: string, succeeded: boolean): LearningProgress {
  const curr = loadProgress();
  const completedIds =
    succeeded && !curr.declarer.completedIds.includes(drillId)
      ? [...curr.declarer.completedIds, drillId]
      : curr.declarer.completedIds;
  return saveProgress({
    ...curr,
    declarer: {
      completedIds,
      attempted: curr.declarer.attempted + 1,
      succeeded: curr.declarer.succeeded + (succeeded ? 1 : 0),
    },
  });
}

export function recordDefenseResult(drillId: string, succeeded: boolean): LearningProgress {
  const curr = loadProgress();
  const completedIds =
    succeeded && !curr.defense.completedIds.includes(drillId)
      ? [...curr.defense.completedIds, drillId]
      : curr.defense.completedIds;
  return saveProgress({
    ...curr,
    defense: {
      completedIds,
      attempted: curr.defense.attempted + 1,
      succeeded: curr.defense.succeeded + (succeeded ? 1 : 0),
    },
  });
}

export function incrementGamesCompleted(): LearningProgress {
  const curr = loadProgress();
  return saveProgress({
    ...curr,
    gamesCompleted: curr.gamesCompleted + 1,
    nextBoardNumber: curr.nextBoardNumber >= 16 ? 1 : curr.nextBoardNumber + 1,
  });
}

export function updateSettings(patch: Partial<UserSettings>): LearningProgress {
  const curr = loadProgress();
  return saveProgress({
    ...curr,
    settings: { ...curr.settings, ...patch },
  });
}

export interface ExportBundle {
  schema: 'bridge-academy-backup-v1';
  exportedAt: string;
  progress: LearningProgress;
  replays: SavedGameRecord[];
}

export async function exportAllData(): Promise<string> {
  const progress = loadProgress();
  const replays = await listGameRecords();
  const bundle: ExportBundle = {
    schema: 'bridge-academy-backup-v1',
    exportedAt: new Date().toISOString(),
    progress,
    replays,
  };
  return JSON.stringify(bundle, null, 2);
}

export async function importAllData(jsonText: string): Promise<{ importedReplays: number }> {
  const parsed = JSON.parse(jsonText) as Partial<ExportBundle>;
  if (parsed.schema !== 'bridge-academy-backup-v1' || !parsed.progress) {
    throw new Error('备份文件格式不匹配（需要 bridge-academy-backup-v1）');
  }
  saveProgress({
    ...createDefaultProgress(),
    ...parsed.progress,
  });
  let count = 0;
  if (Array.isArray(parsed.replays)) {
    for (const rec of parsed.replays) {
      if (rec && rec.id && rec.deal) {
        await saveGameRecord(rec);
        count++;
      }
    }
  }
  return { importedReplays: count };
}

export async function resetAllData(): Promise<LearningProgress> {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  await clearAllGameRecords();
  return fresh;
}
