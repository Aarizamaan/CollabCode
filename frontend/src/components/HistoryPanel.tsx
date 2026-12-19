import { useState, useEffect, useCallback } from 'react';
import { roomService } from '../services/roomService';
import type { SnapshotSummary } from '../types';

interface HistoryPanelProps {
  roomCode: string;
  isHost: boolean;
  onRestored: () => void;
}

export function HistoryPanel({ roomCode, isHost, onRestored }: HistoryPanelProps) {
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await roomService.getSnapshots(roomCode);
      setSnapshots(list);
    } catch {
      setError('Failed to load snapshot history');
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  useEffect(() => {
    let active = true;
    roomService
      .getSnapshots(roomCode)
      .then((list) => {
        if (active) setSnapshots(list);
      })
      .catch(() => {
        if (active) setError('Failed to load snapshot history');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roomCode]);

  const handleRestore = async (id: number) => {
    setRestoringId(id);
    setError('');
    try {
      await roomService.restoreSnapshot(roomCode, id);
      onRestored();
    } catch {
      setError('Failed to restore snapshot');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-200">Version History</h3>
        <button
          onClick={refresh}
          className="text-xs text-indigo-400 hover:text-indigo-300"
        >
          Refresh
        </button>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {loading ? (
        <p className="text-xs text-gray-500">Loading snapshots...</p>
      ) : snapshots.length === 0 ? (
        <p className="text-xs text-gray-500">No saved snapshots yet.</p>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              className="flex items-center justify-between gap-2 bg-gray-950 border border-gray-800 rounded p-2 text-xs"
            >
              <div className="min-w-0">
                <p className="text-gray-200 truncate">
                  {snap.label || 'auto'} · {snap.language}
                </p>
                <p className="text-[11px] text-gray-500">
                  {new Date(snap.createdAt).toLocaleString()}
                  {snap.createdBy ? ` · ${snap.createdBy}` : ''}
                </p>
              </div>
              {isHost && (
                <button
                  onClick={() => handleRestore(snap.id)}
                  disabled={restoringId === snap.id}
                  className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-indigo-300 text-[11px] shrink-0"
                >
                  {restoringId === snap.id ? '...' : 'Restore'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

