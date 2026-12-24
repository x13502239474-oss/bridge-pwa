import { Call, Card, Seat } from '../engine';

/**
 * Reserved interface for future online multiplayer / duplicate tournament extensions.
 * Version 1 is strictly offline-first single-player; no fake networking is exposed.
 */
export interface MultiplayerSeatInfo {
  seat: Seat;
  playerId: string | null;
  displayName: string;
  isAi: boolean;
  connected: boolean;
}

export interface MultiplayerRoomState {
  roomId: string;
  seats: Record<Seat, MultiplayerSeatInfo>;
  scoringFormat: 'SINGLE_BOARD' | 'IMP' | 'MP';
}

export interface MultiplayerTransport {
  readonly available: false;
  readonly statusMessage: string;
  connect(roomId: string): Promise<never>;
  sendBid(call: Call): Promise<never>;
  sendPlay(card: Card): Promise<never>;
  disconnect(): Promise<void>;
}

export const multiplayerStub: MultiplayerTransport = {
  available: false,
  statusMessage: '联机对战与多人 IMP/MP 赛事模块尚未接入后端，当前为纯本地离线版本（已预留扩展接口）。',
  async connect() {
    throw new Error('Multiplayer backend is not implemented in v1.');
  },
  async sendBid() {
    throw new Error('Multiplayer backend is not implemented in v1.');
  },
  async sendPlay() {
    throw new Error('Multiplayer backend is not implemented in v1.');
  },
  async disconnect() {
    // no-op
  },
};
