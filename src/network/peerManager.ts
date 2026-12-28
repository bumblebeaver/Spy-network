import { ChatMessage, GameAction, GameState } from '../game/types';
import { PeerDataConnection, PeerInstance } from '../types/peerjs';

export type NetworkStatus =
  | 'idle'
  | 'initializing'
  | 'waiting_guest'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export type PeerPacket =
  | { type: 'HELLO'; codename: string }
  | {
      type: 'START_MATCH';
      seed: number;
      hostCodename: string;
      guestCodename: string;
    }
  | { type: 'STATE_SNAPSHOT'; state: GameState }
  | { type: 'ACTION_INTENT'; action: GameAction }
  | { type: 'CHAT'; message: ChatMessage }
  | { type: 'REMATCH'; seed: number }
  | { type: 'PING'; ts: number }
  | { type: 'PONG'; ts: number };

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const PEER_PREFIX = 'spynet-v1-';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

async function waitForPeerGlobal(timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (typeof window !== 'undefined' && !window.Peer) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(
        'PeerJS library failed to load from CDN. Check network access.'
      );
    }
    await new Promise((res) => setTimeout(res, 100));
  }
}

export interface PeerCallbacks {
  onStatusChange: (status: NetworkStatus, detail?: string) => void;
  onPacket: (packet: PeerPacket) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: () => void;
}

export class PeerNetworkManager {
  private peer: PeerInstance | null = null;
  private conn: PeerDataConnection | null = null;
  private role: 'host' | 'guest' | null = null;
  private roomCode = '';
  private callbacks: PeerCallbacks;
  private heartbeatTimer: number | null = null;
  private lastPongAt = 0;
  private intentionallyClosed = false;

  constructor(callbacks: PeerCallbacks) {
    this.callbacks = callbacks;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public getRole(): 'host' | 'guest' | null {
    return this.role;
  }

  public isOpen(): boolean {
    return Boolean(this.conn && this.conn.open);
  }

  public async hostRoom(customCode?: string): Promise<string> {
    this.cleanup();
    this.intentionallyClosed = false;
    this.role = 'host';
    this.roomCode = (customCode || generateRoomCode()).toUpperCase();
    this.callbacks.onStatusChange('initializing', 'Allocating secure frequency...');

    await waitForPeerGlobal();
    const PeerCtor = window.Peer!;

    return new Promise((resolve, reject) => {
      const peerId = `${PEER_PREFIX}${this.roomCode}`;
      const peer = new PeerCtor(peerId, {
        debug: 0,
      });
      this.peer = peer;

      let opened = false;

      peer.on('open', () => {
        opened = true;
        this.callbacks.onStatusChange(
          'waiting_guest',
          `Awaiting operative on channel ${this.roomCode}`
        );
        resolve(this.roomCode);
      });

      peer.on('connection', (incomingConn) => {
        // Accept new or reconnecting guest connection
        if (this.conn && this.conn !== incomingConn) {
          try {
            this.conn.close();
          } catch {
            // ignore
          }
        }
        this.attachConnection(incomingConn);
      });

      peer.on('disconnected', () => {
        if (!this.intentionallyClosed && !peer.destroyed) {
          this.callbacks.onStatusChange('reconnecting', 'Signaling link interrupted...');
          try {
            peer.reconnect();
          } catch {
            // ignore
          }
        }
      });

      peer.on('error', (err) => {
        if (!opened && err.type === 'unavailable-id') {
          // Retry once with a fresh room code if collision occurs
          const nextCode = generateRoomCode();
          this.hostRoom(nextCode).then(resolve).catch(reject);
          return;
        }
        const msg = err?.message || 'WebRTC signaling error';
        this.callbacks.onStatusChange('error', msg);
        if (!opened) reject(new Error(msg));
      });
    });
  }

  public async joinRoom(roomCode: string): Promise<void> {
    this.cleanup();
    this.intentionallyClosed = false;
    this.role = 'guest';
    this.roomCode = roomCode.trim().toUpperCase();
    this.callbacks.onStatusChange(
      'connecting',
      `Connecting to channel ${this.roomCode}...`
    );

    await waitForPeerGlobal();
    const PeerCtor = window.Peer!;

    return new Promise((resolve, reject) => {
      const peer = new PeerCtor(undefined, { debug: 0 });
      this.peer = peer;
      let resolved = false;

      const timeout = window.setTimeout(() => {
        if (!resolved) {
          this.callbacks.onStatusChange(
            'error',
            `Channel ${this.roomCode} did not respond. Verify room code.`
          );
          reject(new Error('Connection timed out'));
        }
      }, 12000);

      peer.on('open', () => {
        const targetId = `${PEER_PREFIX}${this.roomCode}`;
        const conn = peer.connect(targetId, {
          reliable: true,
          serialization: 'json',
        });
        this.attachConnection(conn, () => {
          window.clearTimeout(timeout);
          resolved = true;
          resolve();
        });
      });

      peer.on('error', (err) => {
        window.clearTimeout(timeout);
        const msg =
          err.type === 'peer-unavailable'
            ? `Channel ${this.roomCode} not found.`
            : err?.message || 'Unable to join channel';
        this.callbacks.onStatusChange('error', msg);
        if (!resolved) reject(new Error(msg));
      });
    });
  }

  public async reconnect(): Promise<void> {
    if (!this.roomCode || !this.role) return;
    this.callbacks.onStatusChange('reconnecting', 'Re-establishing encrypted link...');

    if (this.role === 'guest') {
      try {
        await this.joinRoom(this.roomCode);
      } catch {
        this.callbacks.onStatusChange(
          'disconnected',
          'Reconnect failed. Verify host is still online and retry.'
        );
      }
    } else if (this.role === 'host') {
      if (this.peer && !this.peer.destroyed && this.peer.disconnected) {
        try {
          this.peer.reconnect();
          this.callbacks.onStatusChange(
            'waiting_guest',
            `Channel ${this.roomCode} reopened. Waiting for peer...`
          );
        } catch {
          await this.hostRoom(this.roomCode);
        }
      } else {
        await this.hostRoom(this.roomCode);
      }
    }
  }

  private attachConnection(conn: PeerDataConnection, onFirstOpen?: () => void) {
    this.conn = conn;

    conn.on('open', () => {
      this.lastPongAt = Date.now();
      this.startHeartbeat();
      this.callbacks.onStatusChange('connected', `Linked · ${this.roomCode}`);
      this.callbacks.onPeerConnected();
      onFirstOpen?.();
    });

    conn.on('data', (raw) => {
      if (!raw || typeof raw !== 'object') return;
      const packet = raw as PeerPacket;
      if (packet.type === 'PING') {
        this.send({ type: 'PONG', ts: packet.ts });
        return;
      }
      if (packet.type === 'PONG') {
        this.lastPongAt = Date.now();
        return;
      }
      this.lastPongAt = Date.now();
      this.callbacks.onPacket(packet);
    });

    conn.on('close', () => {
      this.stopHeartbeat();
      if (!this.intentionallyClosed) {
        this.callbacks.onStatusChange(
          'disconnected',
          'Connection lost'
        );
        this.callbacks.onPeerDisconnected();
      }
    });

    conn.on('error', () => {
      this.stopHeartbeat();
      if (!this.intentionallyClosed) {
        this.callbacks.onStatusChange(
          'disconnected',
          'Connection interrupted'
        );
        this.callbacks.onPeerDisconnected();
      }
    });
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.lastPongAt = Date.now();
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.conn || !this.conn.open) return;
      if (Date.now() - this.lastPongAt > 10000) {
        this.callbacks.onStatusChange('disconnected', 'Connection timed out');
        this.callbacks.onPeerDisconnected();
        this.stopHeartbeat();
        return;
      }
      this.send({ type: 'PING', ts: Date.now() });
    }, 3000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public send(packet: PeerPacket): boolean {
    if (!this.conn || !this.conn.open) return false;
    try {
      this.conn.send(packet);
      return true;
    } catch {
      return false;
    }
  }

  public cleanup() {
    this.intentionallyClosed = true;
    this.stopHeartbeat();
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }
}
