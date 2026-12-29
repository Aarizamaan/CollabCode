import { useState } from 'react';
import { Check, Copy, Download, Link2, Lock, RefreshCw, Shield, Trash2, Unlock } from 'lucide-react';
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
  connected: { dot: 'bg-[var(--pc-sage)]', label: 'Synced' },
  connecting: { dot: 'bg-[var(--pc-amber)] animate-pulse', label: 'Connecting...' },
  reconnecting: { dot: 'bg-[var(--pc-amber)] animate-pulse', label: 'Reconnecting...' },
  disconnected: { dot: 'bg-[var(--pc-danger)]', label: 'Disconnected' },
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
    <div className="pc-panel rounded-xl p-4 space-y-4">
      <div>
        <h2 className="font-display text-base font-semibold text-[var(--pc-text)] truncate">{roomName}</h2>
        <div className="flex items-center justify-between mt-1.5">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className="font-mono-code text-[11px] text-[var(--pc-text-secondary)]">{statusInfo.label}</span>
          </div>
          {status === 'disconnected' && (
            <button
              onClick={onReconnect}
              className="text-xs font-mono-code text-[var(--pc-amber)] hover:text-[var(--pc-amber-hover)] inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="text-[11px] font-mono-code uppercase tracking-wider text-[var(--pc-text-muted)] block mb-1.5">
          Invite Code &amp; Link
        </label>
        <div className="flex items-center gap-1.5">
          <code className="flex-1 bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-amber)] text-xs px-3 py-2 rounded-lg font-mono-code tracking-wider">
            {roomCode}
          </code>
          <button
            onClick={handleCopyCode}
            className="px-2.5 py-2 bg-[var(--pc-surface-2)] hover:border-[var(--pc-border-strong)] border border-[var(--pc-border)] text-[var(--pc-text)] text-xs rounded-lg transition-colors inline-flex items-center gap-1"
            title="Copy room code"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-[var(--pc-sage)]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Copied' : 'Code'}</span>
          </button>
          <button
            onClick={handleCopyLink}
            className="px-2.5 py-2 bg-[var(--pc-surface-2)] hover:border-[var(--pc-border-strong)] border border-[var(--pc-border)] text-[var(--pc-text)] text-xs rounded-lg transition-colors inline-flex items-center gap-1"
            title="Copy invite URL"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[var(--pc-sage)]" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Link'}</span>
          </button>
        </div>
      </div>

      <div>
        <label className="text-[11px] font-mono-code uppercase tracking-wider text-[var(--pc-text-muted)] block mb-1.5">
          Language
        </label>
        <select
          value={language}
          disabled={!isHost && readOnly}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="w-full bg-[var(--pc-bg)] text-[var(--pc-text)] font-mono-code text-xs px-3 py-2 rounded-lg border border-[var(--pc-border)] focus:border-[var(--pc-amber)] focus:outline-none transition-colors disabled:opacity-60"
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
        className="w-full text-xs font-mono-code text-[var(--pc-text)] py-2 rounded-lg border border-[var(--pc-border)] hover:border-[var(--pc-border-strong)] bg-[var(--pc-surface-2)] transition-all inline-flex items-center justify-center gap-1.5"
      >
        <Download className="w-3.5 h-3.5 text-[var(--pc-text-secondary)]" />
        Download .{LANGUAGE_CONFIG[language].extension}
      </button>

      {isHost && (
        <div className="pt-3 border-t border-[var(--pc-border)] space-y-2">
          <p className="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[var(--pc-text-muted)] font-medium">
            Host Controls
          </p>
          {onToggleReadOnly && (
            <button
              onClick={onToggleReadOnly}
              className={`w-full text-xs py-2 px-3 rounded-lg border transition-colors text-left flex items-center justify-between ${
                readOnly
                  ? 'bg-[var(--pc-amber)]/15 border-[var(--pc-amber)]/45 text-[var(--pc-text)]'
                  : 'bg-[var(--pc-bg)] border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:border-[var(--pc-border-strong)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[var(--pc-amber)]" /> Host-only editing
              </span>
              <span className="font-mono-code text-[11px]">{readOnly ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {onToggleLock && (
            <button
              onClick={onToggleLock}
              className={`w-full text-xs py-2 px-3 rounded-lg border transition-colors text-left flex items-center justify-between ${
                locked
                  ? 'bg-[var(--pc-danger)]/12 border-[var(--pc-danger)]/35 text-[var(--pc-danger-text)]'
                  : 'bg-[var(--pc-bg)] border-[var(--pc-border)] text-[var(--pc-text-secondary)] hover:border-[var(--pc-border-strong)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                Lock room
              </span>
              <span className="font-mono-code text-[11px]">{locked ? 'LOCKED' : 'OPEN'}</span>
            </button>
          )}
          {onDeleteRoom && (
            <button
              onClick={onDeleteRoom}
              className="w-full text-xs text-[var(--pc-danger)] py-2 rounded-lg border border-[var(--pc-danger)]/30 hover:bg-[var(--pc-danger)]/10 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Room
            </button>
          )}
        </div>
      )}

      <button
        onClick={onLeaveRoom}
        className="w-full text-xs font-medium text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] py-2 rounded-lg border border-[var(--pc-border)] hover:border-[var(--pc-border-strong)] bg-[var(--pc-bg)] transition-all"
      >
        Back to Workspace
      </button>
    </div>
  );
}
