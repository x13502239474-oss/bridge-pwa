import { describe, expect, it } from 'vitest';
import {
  buildAuctionFromCalls,
  createGame,
  createPlayFromContract,
  evaluateHand,
  isCallLegal,
  parseCall,
  parseHand,
  playCard,
  validateHands,
} from '../src/engine';
import { ALL_LESSONS } from '../src/data/lessons';
import { BIDDING_DRILLS } from '../src/data/trainers/biddingDrills';
import { DECLARER_DRILLS } from '../src/data/trainers/declarerDrills';
import { DEFENSE_DRILLS } from '../src/data/trainers/defenseDrills';
import { TUTORIAL_DEALS } from '../src/data/trainers/tutorialDeals';
import { GLOSSARY_TERMS } from '../src/data/glossary';

describe('Teaching Content & Drill Integrity Verification', () => {
  it('All 26 lessons exist in order 1..26 with valid hands, demos, and glossary refs', () => {
    expect(ALL_LESSONS.length).toBe(26);
    const glossaryIds = new Set(GLOSSARY_TERMS.map((t) => t.id));

    ALL_LESSONS.forEach((lesson, idx) => {
      expect(lesson.number).toBe(idx + 1);
      for (const tid of lesson.keyTermIds) {
        expect(glossaryIds.has(tid), `Lesson ${lesson.id} invalid term ${tid}`).toBe(true);
      }

      if (lesson.demo.type === 'hcp-calculator') {
        const cards = parseHand(lesson.demo.handSpec);
        expect(cards.length, `Lesson ${lesson.id} hcp hand`).toBe(13);
        expect(new Set(cards.map((c) => c.id)).size).toBe(13);
      }

      if (lesson.demo.type === 'shape-analyzer') {
        for (const preset of lesson.demo.presets) {
          const cards = parseHand(preset.handSpec);
          expect(cards.length, `Lesson ${lesson.id} shape preset ${preset.label}`).toBe(13);
          expect(new Set(cards.map((c) => c.id)).size).toBe(13);
        }
      }

      if (lesson.demo.type === 'winner-loser-board') {
        const decl = parseHand(lesson.demo.declarerHandSpec);
        const dummy = parseHand(lesson.demo.dummyHandSpec);
        expect(decl.length).toBe(13);
        expect(dummy.length).toBe(13);
        // Zero overlap between declarer and dummy!
        const allIds = new Set([...decl, ...dummy].map((c) => c.id));
        expect(allIds.size, `Lesson ${lesson.id} winner-loser board overlap`).toBe(26);
      }

      if (lesson.demo.type === 'bidding-board') {
        const bDemo = lesson.demo;
        const calls = bDemo.initialCalls.map(parseCall);
        expect(() => buildAuctionFromCalls(bDemo.dealer, calls)).not.toThrow();
        if (bDemo.handSpec) {
          const cards = parseHand(bDemo.handSpec);
          expect(cards.length).toBe(13);
        }
      }

      if (lesson.practice.handSpec) {
        const cards = parseHand(lesson.practice.handSpec);
        expect(cards.length, `Lesson ${lesson.id} practice hand`).toBe(13);
        expect(new Set(cards.map((c) => c.id)).size).toBe(13);
      }

      if (lesson.practice.auctionPreview) {
        const calls = lesson.practice.auctionPreview.calls.map(parseCall);
        expect(() => buildAuctionFromCalls(lesson.practice.auctionPreview!.dealer, calls)).not.toThrow();
      }
    });
  });

  it('All 36 bidding drills have valid 13-card hands, legal auctions, and legal recommended bids', () => {
    expect(BIDDING_DRILLS.length).toBe(36);
    for (const drill of BIDDING_DRILLS) {
      const cards = parseHand(drill.handSpec);
      expect(cards.length, `Drill ${drill.id} must have 13 cards`).toBe(13);
      expect(new Set(cards.map((c) => c.id)).size, `Drill ${drill.id} duplicate card`).toBe(13);

      const auction = buildAuctionFromCalls(drill.dealer, drill.auctionBefore.map(parseCall));
      expect(auction.currentSeat, `Drill ${drill.id} must end on South's turn`).toBe('S');

      if (drill.questionType === 'HCP') {
        const ev = evaluateHand(cards);
        expect(String(ev.hcp), `Drill ${drill.id} HCP mismatch`).toBe(drill.recommended);
      } else if (drill.questionType === 'BID') {
        const recCall = parseCall(drill.recommended);
        expect(isCallLegal(auction, recCall).legal, `Drill ${drill.id} illegal recommended bid ${drill.recommended}`).toBe(true);
        if (drill.acceptableAlternatives) {
          for (const alt of drill.acceptableAlternatives) {
            expect(isCallLegal(auction, parseCall(alt)).legal, `Drill ${drill.id} illegal alt ${alt}`).toBe(true);
          }
        }
      }
    }
  });

  it('All 12 declarer drills have 52 unique cards and legal opening leads', () => {
    expect(DECLARER_DRILLS.length).toBe(12);
    for (const drill of DECLARER_DRILLS) {
      const valid = validateHands(drill.deal.hands);
      expect(valid.valid, `Declarer drill ${drill.id}: ${valid.error}`).toBe(true);
      const state = createPlayFromContract(drill.deal, drill.contract);
      expect(() => playCard(state, drill.openingLead)).not.toThrow();
    }
  });

  it('All 10 defense drills have 52 unique cards, legal prefill plays, and legal recommended cards', () => {
    expect(DEFENSE_DRILLS.length).toBe(10);
    for (const drill of DEFENSE_DRILLS) {
      const valid = validateHands(drill.deal.hands);
      expect(valid.valid, `Defense drill ${drill.id}: ${valid.error}`).toBe(true);
      let state = createPlayFromContract(drill.deal, drill.contract);
      for (const p of drill.prefillPlays) {
        expect(state.currentTurn, `Defense ${drill.id} prefill seat mismatch`).toBe(p.seat);
        state = playCard(state, p.card);
      }
      expect(state.currentTurn, `Defense ${drill.id} should be userSeat turn`).toBe(drill.userSeat);
      expect(() => playCard(state, drill.recommendedCard), `Defense ${drill.id} recommended card illegal`).not.toThrow();
      if (drill.acceptableCards) {
        for (const alt of drill.acceptableCards) {
          expect(() => playCard(state, alt), `Defense ${drill.id} acceptable card illegal`).not.toThrow();
        }
      }
    }
  });

  it('All 4 tutorial deals have 52 unique cards and start cleanly', () => {
    expect(TUTORIAL_DEALS.length).toBe(4);
    for (const tut of TUTORIAL_DEALS) {
      const valid = validateHands(tut.deal.hands);
      expect(valid.valid, `Tutorial ${tut.id}: ${valid.error}`).toBe(true);
      const game = createGame(tut.deal);
      expect(game.phase).toBe('AUCTION');
    }
  });
});
