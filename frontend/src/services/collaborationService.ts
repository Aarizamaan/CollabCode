import * as Y from 'yjs';
import {
  Awareness,
  encodeAwarenessUpdate,
  applyAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness';
import { roomService } from './roomService';
import type { ConnectionStatus, UserPresence } from '../types';

const MSG_SYNC_UPDATE = 0x00;
const MSG_AWARENESS = 0x01;
const MSG_COMPACT_STATE = 0x02;
const MSG_INIT_STATE = 0x03;
const MSG_CONTROL_EVENT = 0x04;
const MSG_REGISTER_CLIENT = 0x05;

export const CURSOR_COLORS = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#a855f7', // purple
  '#f97316', // orange
  '#3b82f6', // blue
  '#eab308', // yellow
  '#ef4444', // red
];

export function getUserColor(username: string): string {
  // FNV-1a 32-bit hash for well-distributed distinct colors
  let hash = 2166136261;
  for (let i = 0; i < username.length; i++) {
    hash ^= username.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return CURSOR_COLORS[(hash >>> 0) % CURSOR_COLORS.length];
}

export type ControlEvent =
  | { type: 'PEER_LEFT'; clientId: number }
  | { type: 'REQUEST_AWARENESS' }
  | { type: 'READ_ONLY_CHANGED'; readOnly: boolean }
  | { type: 'ROOM_LOCKED'; locked: boolean }
  | { type: 'SNAPSHOT_RESTORED'; snapshotId?: number; restoredBy?: string }
  | { type: 'ROOM_DELETED'; reason?: string }
  | { type: 'ERROR'; message: string };

function buildWsBaseUrl(): string {
  const configured = (import.meta.env.VITE_WS_BASE_URL as string | undefined)?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

export class CollaborationProvider {
  private ws: WebSocket | null = null;
  private doc: Y.Doc;
  private awareness: Awareness;
  private roomCode: string;
  private isHost: boolean;
  private canWrite = true;

  private status: ConnectionStatus = 'connecting';
  private destroyed = false;
  private initialized = false;
  private hasOfflineEdits = false;
  private epoch = 0n;
  private lastSeqSeen = 0;
  private receivedSeqs: Set<number> = new Set();
  private updatesSinceCompact = 0;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private compactInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 20;

  private statusListeners: Set<(status: ConnectionStatus) => void> = new Set();
  private presenceListeners: Set<(users: UserPresence[]) => void> = new Set();
  private controlListeners: Set<(event: ControlEvent) => void> = new Set();

  constructor(
    roomCode: string,
    doc: Y.Doc,
    awareness: Awareness,
    username: string,
    isHost: boolean,
    initialReadOnly = false
  ) {
    this.roomCode = roomCode;
    this.doc = doc;
    this.awareness = awareness;
    this.isHost = isHost;
    this.canWrite = !initialReadOnly || isHost;

    this.awareness.setLocalStateField('user', {
      name: username,
      color: getUserColor(username),
      isHost,
    });

    this.doc.on('update', this.handleDocUpdate);
    this.awareness.on('update', this.handleAwarenessUpdate);
    window.addEventListener('pagehide', this.handlePageHide);

    this.connect();
  }

  setReadOnly(readOnly: boolean) {
    this.canWrite = !readOnly || this.isHost;
  }

  getAwareness(): Awareness {
    return this.awareness;
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  reconnect() {
    if (this.destroyed) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnectAttempts = 0;
    this.connect();
  }

  private setStatus(next: ConnectionStatus) {
    this.status = next;
    this.statusListeners.forEach((listener) => listener(next));
  }

  private async connect() {
    if (this.destroyed) return;
    this.setStatus(this.reconnectAttempts === 0 ? 'connecting' : 'reconnecting');

    let ticket: string;
    try {
      ticket = await roomService.getWsTicket(this.roomCode);
    } catch (err) {
      console.error('[Yjs] Failed to obtain WS ticket:', err);
      this.scheduleReconnect();
      return;
    }

    if (this.destroyed) return;

    const url = `${buildWsBaseUrl()}/ws/yjs/${encodeURIComponent(this.roomCode)}?ticket=${encodeURIComponent(ticket)}`;

    try {
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      this.ws = ws;

      ws.onopen = () => {
        if (this.destroyed || this.ws !== ws) return;
        this.reconnectAttempts = 0;
        this.setStatus('connected');
        this.sendRegisterClient();
        this.broadcastFullAwareness();
        this.startCompactInterval();
      };

      ws.onmessage = (event: MessageEvent) => {
        if (event.data instanceof ArrayBuffer) {
          this.handleMessage(new Uint8Array(event.data));
        }
      };

      ws.onclose = (event) => {
        if (this.ws === ws) {
          this.ws = null;
        }
        this.stopCompactInterval();
        this.initialized = false;

        if (this.destroyed) {
          this.setStatus('disconnected');
          return;
        }

        // 1000 normal close (e.g. room deleted) or 1008 policy violation
        if (event.code === 1000 || event.code === 1008) {
          this.setStatus('disconnected');
          return;
        }

        this.scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose handles reconnect transitions
      };
    } catch (error) {
      console.error('[Yjs] WebSocket creation failed:', error);
      this.scheduleReconnect();
    }
  }

  private handleMessage(data: Uint8Array) {
    if (data.length === 0) return;

    const messageType = data[0];
    switch (messageType) {
      case MSG_INIT_STATE:
        this.handleInitState(data);
        break;
      case MSG_SYNC_UPDATE:
        this.handleRemoteSyncUpdate(data);
        break;
      case MSG_AWARENESS:
        this.handleRemoteAwareness(data.subarray(1));
        break;
      case MSG_CONTROL_EVENT:
        this.handleControlEvent(data.subarray(1));
        break;
      default:
        break;
    }
  }

  private handleInitState(data: Uint8Array) {
    if (data.length < 1 + 8 + 8 + 4 + 4) return;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let offset = 1;

    this.epoch = view.getBigInt64(offset, false);
    offset += 8;

    const baseSeq = Number(view.getBigUint64(offset, false));
    offset += 8;

    const baseLen = view.getInt32(offset, false);
    offset += 4;
    if (baseLen < 0 || offset + baseLen + 4 > data.length) return;

    const baseState = data.subarray(offset, offset + baseLen);
    offset += baseLen;

    const logCount = view.getInt32(offset, false);
    offset += 4;

    let maxSeq = baseSeq;
    const updates: Uint8Array[] = [];
    for (let i = 0; i < logCount; i++) {
      if (offset + 12 > data.length) break;
      const seq = Number(view.getBigUint64(offset, false));
      offset += 8;
      const len = view.getInt32(offset, false);
      offset += 4;
      if (len < 0 || offset + len > data.length) break;
      updates.push(data.subarray(offset, offset + len));
      offset += len;
      if (seq > maxSeq) maxSeq = seq;
    }

    const shouldPushOfflineEdits = this.hasOfflineEdits;
    this.hasOfflineEdits = false;

    this.doc.transact(() => {
      if (baseState.length > 0) {
        try {
          Y.applyUpdate(this.doc, baseState, 'remote');
        } catch (err) {
          console.error('[Yjs] Failed to apply base state:', err);
        }
      }
      for (const update of updates) {
        if (update.length > 0) {
          try {
            Y.applyUpdate(this.doc, update, 'remote');
          } catch (err) {
            console.error('[Yjs] Failed to apply log update:', err);
          }
        }
      }
    }, 'remote');

    this.lastSeqSeen = maxSeq;
    this.receivedSeqs.clear();
    this.updatesSinceCompact = updates.length;
    this.initialized = true;

    if (shouldPushOfflineEdits && this.canWrite) {
      const fullState = Y.encodeStateAsUpdate(this.doc);
      this.sendSyncUpdate(fullState);
    }
  }

  private advanceContiguousSeq(seq: number) {
    if (seq <= this.lastSeqSeen) return;
    this.receivedSeqs.add(seq);
    while (this.receivedSeqs.has(this.lastSeqSeen + 1)) {
      this.lastSeqSeen += 1;
      this.receivedSeqs.delete(this.lastSeqSeen);
    }
  }

  private handleRemoteSyncUpdate(data: Uint8Array) {
    if (data.length <= 9) return;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const seq = Number(view.getBigUint64(1, false));
    const update = data.subarray(9);

    try {
      Y.applyUpdate(this.doc, update, 'remote');
      this.advanceContiguousSeq(seq);
      this.updatesSinceCompact += 1;
      if (this.updatesSinceCompact >= 20) {
        this.sendCompactState();
      }
    } catch (err) {
      console.error('[Yjs] Failed to apply remote update:', err);
    }
  }

  private handleRemoteAwareness(payload: Uint8Array) {
    if (payload.length === 0) return;
    try {
      applyAwarenessUpdate(this.awareness, payload, 'remote');
    } catch (err) {
      console.error('[Yjs] Failed to apply awareness update:', err);
    }
  }

  private handleControlEvent(payload: Uint8Array) {
    try {
      const text = new TextDecoder().decode(payload);
      const event = JSON.parse(text) as ControlEvent;
      if (event.type === 'PEER_LEFT' && typeof event.clientId === 'number') {
        removeAwarenessStates(this.awareness, [event.clientId], 'remote');
      } else if (event.type === 'REQUEST_AWARENESS') {
        this.broadcastFullAwareness();
      } else if (event.type === 'READ_ONLY_CHANGED') {
        this.setReadOnly(event.readOnly);
      }
      this.controlListeners.forEach((listener) => listener(event));
    } catch (err) {
      console.error('[Yjs] Failed to parse control event:', err);
    }
  }

  private handleDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === 'remote') return;

    if (!this.canWrite) return;

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.initialized) {
      this.sendSyncUpdate(update);
      this.updatesSinceCompact += 1;
      if (this.updatesSinceCompact >= 20) {
        this.sendCompactState();
      }
    } else {
      this.hasOfflineEdits = true;
    }
  };

  private handleAwarenessUpdate = (
    changes: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown
  ) => {
    this.notifyPresenceListeners();
    if (origin === 'remote') return;

    const changedClients = changes.added.concat(changes.updated, changes.removed);
    if (changedClients.length === 0) return;

    if (this.ws?.readyState === WebSocket.OPEN) {
      const encoded = encodeAwarenessUpdate(this.awareness, changedClients);
      const frame = new Uint8Array(encoded.length + 1);
      frame[0] = MSG_AWARENESS;
      frame.set(encoded, 1);
      this.ws.send(frame);
    }
  };

  private sendSyncUpdate(update: Uint8Array) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const frame = new Uint8Array(update.length + 1);
    frame[0] = MSG_SYNC_UPDATE;
    frame.set(update, 1);
    this.ws.send(frame);
  }

  private sendRegisterClient() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const frame = new Uint8Array(9);
    frame[0] = MSG_REGISTER_CLIENT;
    const view = new DataView(frame.buffer);
    view.setBigUint64(1, BigInt(this.doc.clientID), false);
    this.ws.send(frame);
  }

  private broadcastFullAwareness() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const encoded = encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
    const frame = new Uint8Array(encoded.length + 1);
    frame[0] = MSG_AWARENESS;
    frame.set(encoded, 1);
    this.ws.send(frame);
  }

  sendCompactState() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.initialized || !this.canWrite) {
      return;
    }
    if (this.updatesSinceCompact === 0) return;

    const state = Y.encodeStateAsUpdate(this.doc);
    const frame = new Uint8Array(1 + 8 + 8 + state.length);
    frame[0] = MSG_COMPACT_STATE;
    const view = new DataView(frame.buffer);
    view.setBigInt64(1, this.epoch, false);
    view.setBigUint64(9, BigInt(this.lastSeqSeen), false);
    frame.set(state, 17);
    this.ws.send(frame);
    this.updatesSinceCompact = 0;
  }

  private startCompactInterval() {
    this.stopCompactInterval();
    this.compactInterval = setInterval(() => {
      this.sendCompactState();
    }, 15_000);
  }

  private stopCompactInterval() {
    if (this.compactInterval) {
      clearInterval(this.compactInterval);
      this.compactInterval = null;
    }
  }

  private scheduleReconnect() {
    if (this.destroyed) return;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus('disconnected');
      return;
    }
    this.setStatus('reconnecting');
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private handlePageHide = () => {
    this.sendCompactState();
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'local');
  };

  private notifyPresenceListeners() {
    const users = this.getActiveUsers();
    this.presenceListeners.forEach((listener) => listener(users));
  }

  getActiveUsers(): UserPresence[] {
    const list: UserPresence[] = [];
    this.awareness.getStates().forEach((state, clientId) => {
      const user = state.user as { name?: string; color?: string; isHost?: boolean } | undefined;
      if (user?.name) {
        list.push({
          clientId,
          username: user.name,
          color: user.color || getUserColor(user.name),
          isHost: Boolean(user.isHost),
          online: true,
        });
      }
    });
    return list;
  }

  onStatusChange(listener: (status: ConnectionStatus) => void) {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  onPresenceChange(listener: (users: UserPresence[]) => void) {
    this.presenceListeners.add(listener);
    listener(this.getActiveUsers());
    return () => {
      this.presenceListeners.delete(listener);
    };
  }

  onControlEvent(listener: (event: ControlEvent) => void) {
    this.controlListeners.add(listener);
    return () => {
      this.controlListeners.delete(listener);
    };
  }

  destroy() {
    this.destroyed = true;
    window.removeEventListener('pagehide', this.handlePageHide);
    this.doc.off('update', this.handleDocUpdate);
    this.awareness.off('update', this.handleAwarenessUpdate);

    this.sendCompactState();
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'local');
    this.stopCompactInterval();

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.close(1000, 'Client leaving');
      this.ws = null;
    }

    this.statusListeners.clear();
    this.presenceListeners.clear();
    this.controlListeners.clear();
    this.setStatus('disconnected');
  }
}
