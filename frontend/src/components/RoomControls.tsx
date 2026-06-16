import { useState } from 'react';
import { LANGUAGE_CONFIG, type SupportedLanguage } from '../types';

interface RoomControlsProps {
  roomCode: string;
  roomName: string;
  language: SupportedLanguage;
  connected: boolean;
  onLanguageChange: (language: SupportedLanguage) => void;
  onLeaveRoom: () => void;
}

export function RoomControls({
  roomCode,
  roomName,
  language,
  connected,
  onLanguageChange,
  onLeaveRoom,
}: RoomControlsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error('Failed to copy room code');
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-4">
      {/* Room Info */}
      <div>
        <h2 className="text-base font-semibold text-white truncate">{roomName}</h2>
        <div className="flex items-center gap-2 mt-1">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
          <span className="text-xs text-gray-400">
            {connected ? 'Connected' : 'Reconnecting...'}
          </span>
        </div>
      </div>

      {/* Room Code */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Room Code</label>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-gray-800 text-indigo-400 text-sm px-3 py-1.5 rounded font-mono tracking-wider">
            {roomCode}
          </code>
          <button
            onClick={handleCopyCode}
            className="p-1.5 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded transition-colors"
            title="Copy room code"
          >
            {copied ? (
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Language Selector */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Language</label>
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="w-full bg-gray-800 text-gray-200 text-sm px-3 py-1.5 rounded border border-gray-700 focus:border-indigo-500 focus:outline-none transition-colors"
        >
          {Object.entries(LANGUAGE_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>
              {config.label}
            </option>
          ))}
        </select>
      </div>

      {/* Leave Room */}
      <button
        onClick={onLeaveRoom}
        className="w-full text-sm text-gray-400 hover:text-red-400 py-2 rounded-md border border-gray-800 hover:border-red-900/50 hover:bg-red-950/20 transition-all"
      >
        Leave Room
      </button>
    </div>
  );
}
