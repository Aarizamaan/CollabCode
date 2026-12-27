import { useState, useEffect, useCallback } from 'react';
import { History, RefreshCw, RotateCcw } from 'lucide-react';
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
    <div className="pc-panel rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="font-mono-code text-xs uppercase tracking-wider text-[#9499A6] inline-flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-[#E8A23B]" /> Version History
        </h3>
        <button
          onClick={refresh}
          className="text-xs font-mono-code text-[#E8A23B] hover:text-[#f0b152] inline-flex items-center gap-1"
        >
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
      </div>

      {error && <p className="text-xs text-[#FECACA]">{error}</p>}

      {loading ? (
        <p className="text-xs text-[#5C6270]">Loading snapshots...</p>
      ) : snapshots.length === 0 ? (
        <p className="text-xs text-[#5C6270]">No saved snapshots yet.</p>
      ) : (
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              className="flex items-center justify-between gap-2 bg-[#07080B] border border-white/[0.06] rounded-lg p-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="font-mono-code text-[#F2EFE9] truncate text-[11px]">
                  {snap.label || 'auto'} · {snap.language}
                </p>
                <p className="font-mono-code text-[10px] text-[#7D8494] mt-0.5">
                  {new Date(snap.createdAt).toLocaleString()}
                  {snap.createdBy ? ` · ${snap.createdBy}` : ''}
                </p>
              </div>
              {isHost && (
                <button
                  onClick={() => handleRestore(snap.id)}
                  disabled={restoringId === snap.id}
                  className="px-2.5 py-1 rounded-md bg-[#171A21] hover:bg-[#1f242e] border border-white/[0.08] text-[#E8A23B] text-[11px] font-mono-code shrink-0 inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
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
