import { describe, expect, it } from 'vitest';
import {
  applyCall,
  buildAuctionFromCalls,
  calculateHcp,
  calculateScore,
  Contract,
  createAuction,
  createDeck,
  createFixedDeal,
  createGame,
  createPlayFromContract,
  dealCards,
  determineTrickWinner,
  evaluateHand,
  exportSnapshot,
  getBoardMeta,
  isCallLegal,
  isCardPlayLegal,
  makeBid,
  makeCard,
  nextSeat,
  parseCall,
  parseHand,
  playCard,
  resolveContract,
  restoreFromSnapshot,
  SEATS,
  validateDeck,
  validateHands,
} from '../src/engine';
import { buildVisibleState, chooseAiBid, chooseAiCard } from '../src/ai';

describe('Bridge Rules Engine & Fair AI (20+ Core Verifications)', () => {
  it('1. Deck has 52 unique cards', () => {
    const deck = createDeck();
    expect(deck.length).toBe(52);
    expect(validateDeck(deck).valid).toBe(true);
  });

  it('2. Every seat receives exactly 13 cards with no duplicates', () => {
    const deal = dealCards(1, 2026);
    expect(validateHands(deal.hands).valid).toBe(true);
    for (const seat of SEATS) {
      expect(deal.hands[seat].length).toBe(13);
    }
    // Total HCP across all 52 cards is always 40
    const totalHcp = SEATS.reduce((sum, s) => sum + calculateHcp(deal.hands[s]), 0);
    expect(totalHcp).toBe(40);
  });

  it('3. Clockwise turn order (N -> E -> S -> W -> N)', () => {
    expect(nextSeat('N')).toBe('E');
    expect(nextSeat('E')).toBe('S');
    expect(nextSeat('S')).toBe('W');
    expect(nextSeat('W')).toBe('N');
  });

  it('4. Legal bidding order (C < D < H < S < NT, strictly increasing)', () => {
    let a = createAuction('N');
    expect(isCallLegal(a, parseCall('1C')).legal).toBe(true);
    a = applyCall(a, parseCall('1H'));
    expect(isCallLegal(a, parseCall('1D')).legal).toBe(false);
    expect(isCallLegal(a, parseCall('1H')).legal).toBe(false);
    expect(isCallLegal(a, parseCall('1S')).legal).toBe(true);
    expect(isCallLegal(a, parseCall('1NT')).legal).toBe(true);
    expect(isCallLegal(a, parseCall('2C')).legal).toBe(true);
  });

  it('5. Auction ends after 3 consecutive passes following a contract bid', () => {
    const a = buildAuctionFromCalls('N', [
      parseCall('1S'),
      parseCall('Pass'),
      parseCall('2S'),
      parseCall('Pass'),
      parseCall('Pass'),
      parseCall('Pass'),
    ]);
    expect(a.isComplete).toBe(true);
    expect(a.isPassedOut).toBe(false);
    expect(isCallLegal(a, parseCall('Pass')).legal).toBe(false);
  });

  it('6. Pass-out when all 4 players pass without any bid', () => {
    const deal = dealCards(1, 77);
    let game = createGame(deal);
    for (let i = 0; i < 4; i++) {
      game = makeBid(game, { type: 'PASS' });
    }
    expect(game.phase).toBe('PASSED_OUT');
    expect(game.contract).toBeNull();
    expect(game.score?.nsScore).toBe(0);
    expect(game.score?.ewScore).toBe(0);
  });

  it('7. Double and Redouble legality rules', () => {
    let a = createAuction('N');
    // Cannot double before any bid
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(false);
    a = applyCall(a, parseCall('1H')); // N bids 1H
    // E (opponent) CAN double
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(true);
    a = applyCall(a, { type: 'PASS' }); // E passes
    // S (partner of N) CANNOT double N's bid
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(false);
    a = applyCall(a, { type: 'PASS' }); // S passes
    // W (opponent) CAN double
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(true);
    a = applyCall(a, { type: 'DOUBLE' }); // W doubles
    // N (doubled side) CAN redouble, CANNOT double again
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(false);
    expect(isCallLegal(a, { type: 'REDOUBLE' }).legal).toBe(true);
    a = applyCall(a, { type: 'REDOUBLE' }); // N redoubles
    // E CANNOT double or redouble a redoubled bid
    expect(isCallLegal(a, { type: 'DOUBLE' }).legal).toBe(false);
    expect(isCallLegal(a, { type: 'REDOUBLE' }).legal).toBe(false);
  });

  it('8. Declarer is the first player of winning side to bid final strain', () => {
    // N opens 1S, E passes, S raises to 4S -> N is declarer, S is dummy, E leads!
    const a = buildAuctionFromCalls('N', [
      parseCall('1S'),
      parseCall('Pass'),
      parseCall('4S'),
      parseCall('Pass'),
      parseCall('Pass'),
      parseCall('Pass'),
    ]);
    const contract = resolveContract(a)!;
    expect(contract.declarer).toBe('N');
    expect(contract.dummy).toBe('S');
    expect(contract.openingLeader).toBe('E');
    expect(contract.targetTricks).toBe(10);
  });

  it('9 & 10. Opening leader is LHO of declarer and dummy reveals ONLY after opening lead', () => {
    const deal = dealCards(1, 99);
    let game = createGame(deal);
    // Dealer N: N Pass, E Pass, S 1NT, W Pass, N Pass, E Pass -> S declarer, N dummy, W opening leader
    game = makeBid(game, parseCall('Pass'));
    game = makeBid(game, parseCall('Pass'));
    game = makeBid(game, parseCall('1NT'));
    game = makeBid(game, parseCall('Pass'));
    game = makeBid(game, parseCall('Pass'));
    game = makeBid(game, parseCall('Pass'));

    expect(game.phase).toBe('PLAY');
    expect(game.contract?.declarer).toBe('S');
    expect(game.contract?.dummy).toBe('N');
    expect(game.contract?.openingLeader).toBe('W');
    expect(game.currentTurn).toBe('W');
    expect(game.dummyRevealed).toBe(false);

    // Before opening lead, W's VisibleGameState must NOT expose dummyHand!
    const visBeforeLead = buildVisibleState(game);
    expect(visBeforeLead.dummyHand).toBeNull();

    // W plays opening lead -> dummy immediately revealed!
    const leadCard = game.remainingHands.W[0];
    game = playCard(game, leadCard);
    expect(game.dummyRevealed).toBe(true);
    const visAfterLead = buildVisibleState(game);
    expect(visAfterLead.dummyHand?.length).toBe(13);
  });

  it('11. Must follow suit when able', () => {
    const hand = parseHand('S:AK2 H:Q74 D:J953 C:862');
    const trick = {
      number: 1,
      leader: 'W' as const,
      plays: [{ seat: 'W' as const, card: makeCard('H', 14) }],
      winner: null,
    };
    // Has hearts -> cannot play spade
    expect(isCardPlayLegal(hand, makeCard('S', 14), trick).legal).toBe(false);
    // Playing heart is legal
    expect(isCardPlayLegal(hand, makeCard('H', 4), trick).legal).toBe(true);
    // Void in clubs -> may play anything
    const voidHand = parseHand('S:AKQ2 H:QJ74 D:KJ953 C:');
    const clubTrick = {
      number: 1,
      leader: 'W' as const,
      plays: [{ seat: 'W' as const, card: makeCard('C', 14) }],
      winner: null,
    };
    expect(isCardPlayLegal(voidHand, makeCard('S', 2), clubTrick).legal).toBe(true);
  });

  it('12. No Trump trick winner: highest card of led suit wins', () => {
    const winner = determineTrickWinner(
      [
        { seat: 'W', card: makeCard('H', 10) },
        { seat: 'N', card: makeCard('H', 13) },
        { seat: 'E', card: makeCard('S', 14) }, // off-suit Ace cannot win in NT!
        { seat: 'S', card: makeCard('H', 12) },
      ],
      'NT'
    );
    expect(winner).toBe('N');
  });

  it('13. Trump trick winner: highest trump beats led suit', () => {
    const winner = determineTrickWinner(
      [
        { seat: 'W', card: makeCard('H', 14) },
        { seat: 'N', card: makeCard('S', 2) }, // ruff with small spade
        { seat: 'E', card: makeCard('S', 7) }, // over-ruff!
        { seat: 'S', card: makeCard('H', 13) },
      ],
      'S'
    );
    expect(winner).toBe('E');
  });

  it('14 & 15. Trick winner leads next trick and game completes after 13 tricks', () => {
    const deal = dealCards(1, 202601);
    const contract: Contract = {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    };
    let state = createPlayFromContract(deal, contract);

    let lastWinner = contract.openingLeader;
    for (let t = 0; t < 13; t++) {
      expect(state.currentTurn).toBe(lastWinner);
      for (let p = 0; p < 4; p++) {
        const vis = buildVisibleState(state);
        const rec = chooseAiCard(vis, 2);
        state = playCard(state, rec.card);
      }
      lastWinner = state.tricks[t].winner!;
    }
    expect(state.phase).toBe('COMPLETE');
    expect(state.tricks.length).toBe(13);
    expect(state.tricksWon.NS + state.tricksWon.EW).toBe(13);
    expect(state.score).not.toBeNull();
  });

  it('16, 17 & 18. Standard Duplicate scoring (part-score, game, slam, X/XX, vul vs non-vul, undertricks)', () => {
    const makeContract = (
      level: Contract['level'],
      strain: Contract['strain'],
      doubled: Contract['doubled'] = 'NONE'
    ): Contract => ({
      level,
      strain,
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled,
      targetTricks: level + 6,
    });

    // Prompt's exact example: 4S non-vul making exact -> 120 + 300 = 420
    const s4sNv = calculateScore(makeContract(4, 'S'), 10, 'NONE');
    expect(s4sNv.made).toBe(true);
    expect(s4sNv.declarerPoints).toBe(420);

    // 4S vul making exact -> 120 + 500 = 620
    expect(calculateScore(makeContract(4, 'S'), 10, 'NS').declarerPoints).toBe(620);

    // 3NT non-vul +1 -> 100 + 300 + 30 = 430
    expect(calculateScore(makeContract(3, 'NT'), 10, 'NONE').declarerPoints).toBe(430);

    // 2C part-score making exact -> 40 + 50 = 90
    expect(calculateScore(makeContract(2, 'C'), 8, 'NONE').declarerPoints).toBe(90);

    // 2S doubled making exact (non-vul): 60*2=120 (>=100 game!) + 300 + 50 insult = 470
    expect(calculateScore(makeContract(2, 'S', 'DOUBLED'), 8, 'NONE').declarerPoints).toBe(470);

    // 6NT vul making exact: 190 + 500 game + 750 small slam = 1440
    expect(calculateScore(makeContract(6, 'NT'), 12, 'NS').declarerPoints).toBe(1440);

    // 7S non-vul making exact: 210 + 300 + 1000 = 1510
    expect(calculateScore(makeContract(7, 'S'), 13, 'NONE').declarerPoints).toBe(1510);

    // Undertricks: down 2 undoubled (non-vul -100, vul -200)
    expect(calculateScore(makeContract(4, 'H'), 8, 'NONE').declarerPoints).toBe(-100);
    expect(calculateScore(makeContract(4, 'H'), 8, 'BOTH').declarerPoints).toBe(-200);

    // Doubled undertricks: down 3 non-vul = -(100+200+200) = -500; vul = -(200+300+300) = -800
    expect(calculateScore(makeContract(4, 'H', 'DOUBLED'), 7, 'NONE').declarerPoints).toBe(-500);
    expect(calculateScore(makeContract(4, 'H', 'DOUBLED'), 7, 'NS').declarerPoints).toBe(-800);

    // Redoubled undertricks: down 2 vul = -(400+600) = -1000
    expect(calculateScore(makeContract(4, 'H', 'REDOUBLED'), 8, 'NS').declarerPoints).toBe(-1000);
  });

  it('19. Snapshot export and restore reproduces exact game state', () => {
    const deal = dealCards(5, 4242);
    let state = createGame(deal);
    state = makeBid(state, parseCall('1NT'));
    state = makeBid(state, parseCall('Pass'));
    state = makeBid(state, parseCall('3NT'));
    state = makeBid(state, parseCall('Pass'));
    state = makeBid(state, parseCall('Pass'));
    state = makeBid(state, parseCall('Pass'));
    // Play 5 cards
    for (let i = 0; i < 5; i++) {
      const vis = buildVisibleState(state);
      state = playCard(state, chooseAiCard(vis, 2).card);
    }
    const snap = exportSnapshot(state);
    const restored = restoreFromSnapshot(snap);
    expect(restored.phase).toBe(state.phase);
    expect(restored.currentTurn).toBe(state.currentTurn);
    expect(restored.tricks.length).toBe(state.tricks.length);
    expect(restored.currentTrick?.plays.length).toBe(state.currentTrick?.plays.length);
    expect(restored.remainingHands.S.map((c) => c.id)).toEqual(state.remainingHands.S.map((c) => c.id));
  });

  it('20. AI strictly cannot read hidden hands (invariant under hidden-hand swaps across L1-L5)', () => {
    // Two deals where South & North (dummy) are identical, but East & West hands are completely swapped!
    const dealA = createFixedDeal(1, {
      N: 'S:QJ5 H:A84 D:K962 C:743',
      S: 'S:AK94 H:K72 D:AQ5 C:J82',
      E: 'S:1083 H:Q1096 D:J84 C:AQ9',
      W: 'S:762 H:J53 D:1073 C:K1065',
    });
    const dealB = createFixedDeal(1, {
      N: 'S:QJ5 H:A84 D:K962 C:743',
      S: 'S:AK94 H:K72 D:AQ5 C:J82',
      E: 'S:762 H:J53 D:1073 C:K1065', // swapped with W!
      W: 'S:1083 H:Q1096 D:J84 C:AQ9', // swapped with E!
    });

    // Test during AUCTION for South
    let gA = createGame(dealA);
    let gB = createGame(dealB);
    // Advance to South's turn (N Pass, E Pass)
    gA = makeBid(makeBid(gA, parseCall('Pass')), parseCall('Pass'));
    gB = makeBid(makeBid(gB, parseCall('Pass')), parseCall('Pass'));

    for (const lvl of [1, 2, 3, 4, 5] as const) {
      const bidA = chooseAiBid(buildVisibleState(gA), lvl);
      const bidB = chooseAiBid(buildVisibleState(gB), lvl);
      expect(bidA.call).toEqual(bidB.call);
    }

    // Test during PLAY for South (declarer) after W leads S6 in dealA vs S10? Use identical lead!
    // Put S2 in W for both deals by moving S2 into W in both, swapping other EW cards
    const dealPlayA = createFixedDeal(1, {
      N: 'S:QJ5 H:A84 D:K962 C:743',
      S: 'S:AK94 H:K72 D:AQ5 C:J82',
      E: 'S:1083 H:Q1096 D:J84 C:AQ9',
      W: 'S:762 H:J53 D:1073 C:K1065',
    });
    const dealPlayB = createFixedDeal(1, {
      N: 'S:QJ5 H:A84 D:K962 C:743',
      S: 'S:AK94 H:K72 D:AQ5 C:J82',
      E: 'S:763 H:J53 D:1073 C:K1065',
      W: 'S:1082 H:Q1096 D:J84 C:AQ9',
    });
    const c: Contract = {
      level: 3,
      strain: 'NT',
      declarer: 'S',
      dummy: 'N',
      openingLeader: 'W',
      partnership: 'NS',
      doubled: 'NONE',
      targetTricks: 9,
    };
    let pA = createPlayFromContract(dealPlayA, c);
    let pB = createPlayFromContract(dealPlayB, c);
    // Both W lead S2, N plays S5, E plays S3 -> now South's turn with IDENTICAL visible state!
    pA = playCard(playCard(playCard(pA, makeCard('S', 2)), makeCard('S', 5)), makeCard('S', 3));
    pB = playCard(playCard(playCard(pB, makeCard('S', 2)), makeCard('S', 5)), makeCard('S', 3));

    for (const lvl of [1, 2, 3, 4, 5] as const) {
      const cardA = chooseAiCard(buildVisibleState(pA), lvl);
      const cardB = chooseAiCard(buildVisibleState(pB), lvl);
      expect(cardA.card.id).toBe(cardB.card.id);
    }
  });

  it('21. Hand evaluation & prompt HCP example (AK84 / QJ7 / K95 / 862 = 13 HCP)', () => {
    const hand = parseHand('S:AK84 H:QJ7 D:K95 C:862');
    const ev = evaluateHand(hand);
    expect(ev.hcp).toBe(13);
    expect(ev.shapeString).toBe('4-3-3-3');
    expect(ev.isBalanced).toBe(true);
  });

  it('22. 16-board Duplicate rotation matches standard schedule', () => {
    expect(getBoardMeta(1)).toEqual({ dealer: 'N', vulnerability: 'NONE' });
    expect(getBoardMeta(2)).toEqual({ dealer: 'E', vulnerability: 'NS' });
    expect(getBoardMeta(3)).toEqual({ dealer: 'S', vulnerability: 'EW' });
    expect(getBoardMeta(4)).toEqual({ dealer: 'W', vulnerability: 'BOTH' });
    expect(getBoardMeta(16)).toEqual({ dealer: 'W', vulnerability: 'EW' });
    expect(getBoardMeta(17)).toEqual(getBoardMeta(1));
  });
});
