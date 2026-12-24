import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultProgress,
  exportAllData,
  importAllData,
  loadProgress,
  markLessonCompleted,
  recordBiddingResult,
  recordDeclarerResult,
  recordDefenseResult,
  resetAllData,
  saveProgress,
  toggleBiddingBookmark,
} from '../src/storage';

describe('Local Storage & Learning Progress Backup', () => {
  beforeEach(async () => {
    await resetAllData();
  });

  it('Tracks completed lessons, bidding stats, mistakes, bookmarks, declarer & defense drills', () => {
    saveProgress(createDefaultProgress());
    let p = markLessonCompleted('lesson-01');
    expect(p.completedLessonIds).toContain('lesson-01');
    expect(p.lastLessonId).toBe('lesson-01');

    p = recordBiddingResult('bid-open-01', '开叫判断', false);
    expect(p.bidding.attempted).toBe(1);
    expect(p.bidding.correct).toBe(0);
    expect(p.bidding.mistakeIds).toContain('bid-open-01');

    // Retrying and getting it right removes it from mistakeIds
    p = recordBiddingResult('bid-open-01', '开叫判断', true);
    expect(p.bidding.attempted).toBe(2);
    expect(p.bidding.correct).toBe(1);
    expect(p.bidding.mistakeIds).not.toContain('bid-open-01');

    p = toggleBiddingBookmark('bid-1nt-01');
    expect(p.bidding.bookmarkIds).toContain('bid-1nt-01');

    p = recordDeclarerResult('dec-01', true);
    expect(p.declarer.completedIds).toContain('dec-01');

    p = recordDefenseResult('def-01', true);
    expect(p.defense.completedIds).toContain('def-01');
  });

  it('Exports and re-imports full backup JSON cleanly', async () => {
    markLessonCompleted('lesson-01');
    markLessonCompleted('lesson-02');
    recordBiddingResult('bid-hcp-01', '高张点计算', true);

    const backup = await exportAllData();
    await resetAllData();
    expect(loadProgress().completedLessonIds.length).toBe(0);

    await importAllData(backup);
    const restored = loadProgress();
    expect(restored.completedLessonIds).toEqual(['lesson-01', 'lesson-02']);
    expect(restored.bidding.correct).toBe(1);
  });
});
