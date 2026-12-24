import { AuctionState } from './auction';
import { Contract, nextSeat, partnerOf, partnershipOf } from './types';

export function resolveContract(auction: AuctionState): Contract | null {
  if (!auction.isComplete || auction.isPassedOut || !auction.lastBid) {
    return null;
  }

  const finalBid = auction.lastBid;
  const winningPartnership = partnershipOf(finalBid.seat);

  // Declarer is the FIRST member of the winning partnership who bid the final strain
  const firstMatchingEntry = auction.entries.find(
    (entry) =>
      entry.call.type === 'BID' &&
      entry.call.strain === finalBid.strain &&
      partnershipOf(entry.seat) === winningPartnership
  );

  const declarer = firstMatchingEntry ? firstMatchingEntry.seat : finalBid.seat;
  const dummy = partnerOf(declarer);
  const openingLeader = nextSeat(declarer);

  return {
    level: finalBid.level,
    strain: finalBid.strain,
    declarer,
    dummy,
    openingLeader,
    partnership: winningPartnership,
    doubled: auction.doubled,
    targetTricks: finalBid.level + 6,
  };
}

export function formatContractText(contract: Pick<Contract, 'level' | 'strain' | 'doubled'>): string {
  const dblSuffix =
    contract.doubled === 'DOUBLED' ? ' X' : contract.doubled === 'REDOUBLED' ? ' XX' : '';
  return `${contract.level}${contract.strain}${dblSuffix}`;
}
