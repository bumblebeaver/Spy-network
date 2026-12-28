// Minimal TypeScript declarations for PeerJS loaded via CDN (window.Peer)

export interface PeerDataConnection {
  peer: string;
  open: boolean;
  send(data: unknown): void;
  close(): void;
  on(event: 'open', cb: () => void): void;
  on(event: 'data', cb: (data: unknown) => void): void;
  on(event: 'close', cb: () => void): void;
  on(event: 'error', cb: (err: Error & { type?: string }) => void): void;
}

export interface PeerInstance {
  id: string;
  disconnected: boolean;
  destroyed: boolean;
  connect(peerId: string, options?: { reliable?: boolean; serialization?: string }): PeerDataConnection;
  reconnect(): void;
  destroy(): void;
  on(event: 'open', cb: (id: string) => void): void;
  on(event: 'connection', cb: (conn: PeerDataConnection) => void): void;
  on(event: 'disconnected', cb: () => void): void;
  on(event: 'close', cb: () => void): void;
  on(event: 'error', cb: (err: Error & { type?: string }) => void): void;
}

export interface PeerConstructor {
  new (id?: string, options?: Record<string, unknown>): PeerInstance;
}

declare global {
  interface Window {
    Peer?: PeerConstructor;
  }
}
