import { useState } from 'react';
import { LANGUAGE_CONFIG, type ConnectionStatus, type SupportedLanguage } from '../types';

interface RoomControlsProps {
  roomCode: string;
  roomName: string;
  language: SupportedLanguage;
  status: ConnectionStatus;
  isHost: boolean;
  locked: boolean;
  readOnly: boolean;
  onLanguageChange: (language: SupportedLanguage) => void;
  onReconnect: () => void;
  onDownloadCode: () => void;
  onToggleLock?: () => void;
  onToggleReadOnly?: () => void;
  onDeleteRoom?: () => void;
  onLeaveRoom: () => void;
}

const STATUS_STYLE: Record<ConnectionStatus, { dot: string; label: string }> = {
  connected: { dot: 'bg-emerald-400', label: 'Synced' },
  connecting: { dot: 'bg-amber-400 animate-pulse', label: 'Connecting...' },
  reconnecting: { dot: 'bg-amber-400 animate-pulse', label: 'Reconnecting...' },
  disconnected: { dot: 'bg-red-400', label: 'Disconnected' },
};

export function RoomControls({
  roomCode,
  roomName,
  language,
  status,
  isHost,
  locked,
  readOnly,
  onLanguageChange,
  onReconnect,
  onDownloadCode,
  onToggleLock,
  onToggleReadOnly,
  onDeleteRoom,
  onLeaveRoom,
}: RoomControlsProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/room/${roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const statusInfo = STATUS_STYLE[status];

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-white truncate">{roomName}</h2>
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className="text-xs text-gray-400">{statusInfo.label}</span>
          </div>
          {status === 'disconnected' && (
            <button
              onClick={onReconnect}
              className="text-xs text-indigo-400 hover:text-indigo-300 underline"
            >
              Retry
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="text-xs text-gray-500 block mb-1">Room Code</label>
        <div className="flex items-center gap-1.5">
          <code className="flex-1 bg-gray-800 text-indigo-400 text-sm px-3 py-1.5 rounded font-mono tracking-wider">
            {roomCode}
          </code>
          <button
            onClick={handleCopyCode}
            className="px-2 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded transition-colors"
            title="Copy room code"
          >
            {copiedCode ? 'Copied' : 'Code'}
          </button>
          <button
            onClick={handleCopyLink}
            className="px-2 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded transition-colors"
            title="Copy invite URL"
          >
            {copiedLink ? 'Copied' : 'Link'}
          </button>
        </div>
      </div>

      <div>
        <label className="text-xs text-gray-500 block mb-1">Language</label>
        <select
          value={language}
          disabled={!isHost && readOnly}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="w-full bg-gray-800 text-gray-200 text-sm px-3 py-1.5 rounded border border-gray-700 focus:border-indigo-500 focus:outline-none transition-colors disabled:opacity-60"
        >
          {Object.entries(LANGUAGE_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>
              {config.label}{config.runnable ? '' : ' (editor)'}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={onDownloadCode}
        className="w-full text-xs text-gray-300 hover:text-white py-1.5 rounded-md border border-gray-800 hover:border-gray-700 bg-gray-800/50 hover:bg-gray-800 transition-all"
      >
        Download .{LANGUAGE_CONFIG[language].extension}
      </button>

      {isHost && (
        <div className="pt-2 border-t border-gray-800 space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">Host Controls</p>
          {onToggleReadOnly && (
            <button
              onClick={onToggleReadOnly}
              className={`w-full text-xs py-1.5 px-2.5 rounded border transition-colors text-left flex items-center justify-between ${
                readOnly
                  ? 'bg-amber-950/40 border-amber-700/60 text-amber-300'
                  : 'bg-gray-800/60 border-gray-700 text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span>Host-only editing</span>
              <span>{readOnly ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {onToggleLock && (
            <button
              onClick={onToggleLock}
              className={`w-full text-xs py-1.5 px-2.5 rounded border transition-colors text-left flex items-center justify-between ${
                locked
                  ? 'bg-rose-950/40 border-rose-700/60 text-rose-300'
                  : 'bg-gray-800/60 border-gray-700 text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span>Lock room</span>
              <span>{locked ? 'LOCKED' : 'OPEN'}</span>
            </button>
          )}
          {onDeleteRoom && (
            <button
              onClick={onDeleteRoom}
              className="w-full text-xs text-red-400 hover:text-red-300 py-1.5 rounded border border-red-900/40 hover:bg-red-950/30 transition-colors"
            >
              Delete Room
            </button>
          )}
        </div>
      )}

      <button
        onClick={onLeaveRoom}
        className="w-full text-sm text-gray-400 hover:text-red-400 py-2 rounded-md border border-gray-800 hover:border-red-900/50 hover:bg-red-950/20 transition-all"
      >
        Back to Dashboard
      </button>
    </div>
  );
}
