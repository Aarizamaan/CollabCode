import { useEffect, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { Awareness } from 'y-protocols/awareness';
import { CollaborationProvider, type ControlEvent } from '../services/collaborationService';
import type { ConnectionStatus, UserPresence } from '../types';

interface CollaborationSession {
  yDoc: Y.Doc;
  yText: Y.Text;
  yMeta: Y.Map<unknown>;
  yChat: Y.Array<unknown>;
  awareness: Awareness;
  provider: CollaborationProvider;
}

interface UseCollaborationOptions {
  roomCode: string;
  username: string;
  isHost: boolean;
  initialReadOnly: boolean;
  enabled: boolean;
  sessionVersion?: number;
  onControlEvent?: (event: ControlEvent) => void;
}

export function useCollaboration({
  roomCode,
  username,
  isHost,
  initialReadOnly,
  enabled,
  sessionVersion = 0,
  onControlEvent,
}: UseCollaborationOptions) {
  const [session, setSession] = useState<CollaborationSession | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [activeUsers, setActiveUsers] = useState<UserPresence[]>([]);

  useEffect(() => {
    if (!enabled || !roomCode || !username) {
      return;
    }

    const yDoc = new Y.Doc();
    const awareness = new Awareness(yDoc);
    const provider = new CollaborationProvider(
      roomCode,
      yDoc,
      awareness,
      username,
      isHost,
      initialReadOnly
    );

    const unsubStatus = provider.onStatusChange(setStatus);
    const unsubPresence = provider.onPresenceChange(setActiveUsers);
    const unsubControl = onControlEvent ? provider.onControlEvent(onControlEvent) : () => {};

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setSession({
          yDoc,
          yText: yDoc.getText('monaco'),
          yMeta: yDoc.getMap('meta'),
          yChat: yDoc.getArray('chat'),
          awareness,
          provider,
        });
      }
    });

    return () => {
      cancelled = true;
      unsubStatus();
      unsubPresence();
      unsubControl();
      provider.destroy();
      awareness.destroy();
      yDoc.destroy();
      queueMicrotask(() => {
        setSession((prev) => (prev?.yDoc === yDoc ? null : prev));
      });
    };
  }, [enabled, roomCode, username, isHost, initialReadOnly, sessionVersion, onControlEvent]);

  const reconnect = useCallback(() => {
    session?.provider.reconnect();
  }, [session]);

  return {
    yDoc: session?.yDoc ?? null,
    yText: session?.yText ?? null,
    yMeta: session?.yMeta ?? null,
    yChat: session?.yChat ?? null,
    awareness: session?.awareness ?? null,
    provider: session?.provider ?? null,
    status,
    connected: status === 'connected',
    activeUsers,
    reconnect,
  };
}
