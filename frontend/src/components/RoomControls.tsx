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
  connected: { dot: 'bg-[#34D399]', label: 'Synced' },
  connecting: { dot: 'bg-[#E8A23B] animate-pulse', label: 'Connecting...' },
  reconnecting: { dot: 'bg-[#E8A23B] animate-pulse', label: 'Reconnecting...' },
  disconnected: { dot: 'bg-[#F25F5C]', label: 'Disconnected' },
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
        <h2 className="font-display text-base font-semibold text-[#F2EFE9] truncate">{roomName}</h2>
        <div className="flex items-center justify-between mt-1.5">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className="font-mono-code text-[11px] text-[#9499A6]">{statusInfo.label}</span>
          </div>
          {status === 'disconnected' && (
            <button
              onClick={onReconnect}
              className="text-xs font-mono-code text-[#E8A23B] hover:text-[#f0b152] inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="text-[11px] font-mono-code uppercase tracking-wider text-[#7D8494] block mb-1.5">
          Invite Code &amp; Link
        </label>
        <div className="flex items-center gap-1.5">
          <code className="flex-1 bg-[#090A0D] border border-white/[0.08] text-[#E8A23B] text-xs px-3 py-2 rounded-lg font-mono-code tracking-wider">
            {roomCode}
          </code>
          <button
            onClick={handleCopyCode}
            className="px-2.5 py-2 bg-[#171A21] hover:bg-[#1f242e] border border-white/[0.08] text-[#D6D3CC] text-xs rounded-lg transition-colors inline-flex items-center gap-1"
            title="Copy room code"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Copied' : 'Code'}</span>
          </button>
          <button
            onClick={handleCopyLink}
            className="px-2.5 py-2 bg-[#171A21] hover:bg-[#1f242e] border border-white/[0.08] text-[#D6D3CC] text-xs rounded-lg transition-colors inline-flex items-center gap-1"
            title="Copy invite URL"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Link'}</span>
          </button>
        </div>
      </div>

      <div>
        <label className="text-[11px] font-mono-code uppercase tracking-wider text-[#7D8494] block mb-1.5">
          Language
        </label>
        <select
          value={language}
          disabled={!isHost && readOnly}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="w-full bg-[#090A0D] text-[#F2EFE9] font-mono-code text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:border-[#E8A23B] focus:outline-none transition-colors disabled:opacity-60"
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
        className="w-full text-xs font-mono-code text-[#D6D3CC] hover:text-[#F2EFE9] py-2 rounded-lg border border-white/[0.08] hover:border-white/[0.16] bg-[#171A21]/60 hover:bg-[#171A21] transition-all inline-flex items-center justify-center gap-1.5"
      >
        <Download className="w-3.5 h-3.5 text-[#9499A6]" />
        Download .{LANGUAGE_CONFIG[language].extension}
      </button>

      {isHost && (
        <div className="pt-3 border-t border-white/[0.08] space-y-2">
          <p className="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#7D8494] font-medium">
            Host Controls
          </p>
          {onToggleReadOnly && (
            <button
              onClick={onToggleReadOnly}
              className={`w-full text-xs py-2 px-3 rounded-lg border transition-colors text-left flex items-center justify-between ${
                readOnly
                  ? 'bg-[#1B150A] border-[#E8A23B]/40 text-[#F5C97B]'
                  : 'bg-[#090A0D] border-white/[0.08] text-[#D6D3CC] hover:border-white/[0.16]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Host-only editing
              </span>
              <span className="font-mono-code text-[11px]">{readOnly ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {onToggleLock && (
            <button
              onClick={onToggleLock}
              className={`w-full text-xs py-2 px-3 rounded-lg border transition-colors text-left flex items-center justify-between ${
                locked
                  ? 'bg-[#F25F5C]/12 border-[#F25F5C]/35 text-[#FECACA]'
                  : 'bg-[#090A0D] border-white/[0.08] text-[#D6D3CC] hover:border-white/[0.16]'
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
              className="w-full text-xs text-[#F25F5C] hover:text-[#FECACA] py-2 rounded-lg border border-[#F25F5C]/25 hover:bg-[#F25F5C]/10 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Room
            </button>
          )}
        </div>
      )}

      <button
        onClick={onLeaveRoom}
        className="w-full text-xs font-medium text-[#9499A6] hover:text-[#F2EFE9] py-2 rounded-lg border border-white/[0.08] hover:border-white/[0.16] bg-[#090A0D] transition-all"
      >
        Back to Workspace
      </button>
    </div>
  );
}
