import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Download,
  History,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Play,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { CollaborativeEditor } from '../components/CollaborativeEditor';
import { ActiveUsersPanel } from '../components/ActiveUsersPanel';
import { RoomControls } from '../components/RoomControls';
import { OutputPanel } from '../components/OutputPanel';
import { DebugAgentPanel } from '../components/DebugAgentPanel';
import { ChatPanel } from '../components/ChatPanel';
import { HistoryPanel } from '../components/HistoryPanel';
import { useCollaboration } from '../hooks/useCollaboration';
import { useAuth } from '../hooks/useAuth';
import { roomService } from '../services/roomService';
import { executionService } from '../services/executionService';
import type { ControlEvent } from '../services/collaborationService';
import { applyMinimalTextDiff } from '../utils/textDiff';
import {
  LANGUAGE_CONFIG,
  isSupportedLanguage,
  type ExecutionResult,
  type Room,
  type SupportedLanguage,
} from '../types';

type SidebarTab = 'people' | 'output' | 'ai' | 'chat' | 'history';

const STATUS_DOT: Record<string, { color: string; label: string }> = {
  connected: { color: 'bg-[var(--pc-sage)]', label: 'Synced' },
  connecting: { color: 'bg-[var(--pc-amber)] animate-pulse', label: 'Connecting' },
  reconnecting: { color: 'bg-[var(--pc-amber)] animate-pulse', label: 'Reconnecting' },
  disconnected: { color: 'bg-[var(--pc-danger)]', label: 'Disconnected' },
};

export function EditorPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [room, setRoom] = useState<Room | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>('javascript');
  const [readOnly, setReadOnly] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<SidebarTab>('people');
  const [sessionVersion, setSessionVersion] = useState(0);

  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<ExecutionResult | null>(null);
  const [runError, setRunError] = useState('');

  const normalizedRoomCode = (roomCode || '').trim().toUpperCase();
  const isHost = Boolean(room && user && room.ownerUsername === user.username);

  useEffect(() => {
    if (!normalizedRoomCode) return;
    let active = true;

    roomService
      .joinRoom({ roomCode: normalizedRoomCode })
      .then((roomData) => {
        if (!active) return;
        setRoom(roomData);
        setLocked(Boolean(roomData.locked));
        setReadOnly(Boolean(roomData.readOnly));
        if (isSupportedLanguage(roomData.language)) {
          setLanguage(roomData.language);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const apiError = err as { response?: { data?: { error?: string } } };
        setError(apiError.response?.data?.error || 'Failed to load room');
      })
      .finally(() => {
        if (active) setLoadingRoom(false);
      });

    return () => {
      active = false;
    };
  }, [normalizedRoomCode]);

  const handleControlEvent = useCallback(
    (event: ControlEvent) => {
      if (event.type === 'READ_ONLY_CHANGED') {
        setReadOnly(event.readOnly);
        setNotice(event.readOnly ? 'Host enabled read-only mode' : 'Editing unlocked for all members');
      } else if (event.type === 'ROOM_LOCKED') {
        setLocked(event.locked);
        setNotice(event.locked ? 'Room locked to new joiners' : 'Room unlocked');
      } else if (event.type === 'SNAPSHOT_RESTORED') {
        setSessionVersion((v) => v + 1);
        setNotice(`Snapshot restored by ${event.restoredBy || 'host'}`);
      } else if (event.type === 'ROOM_DELETED') {
        navigate('/dashboard', { replace: true });
      } else if (event.type === 'ERROR') {
        setNotice(event.message);
      }
    },
    [navigate]
  );

  const { yDoc, yText, yMeta, yChat, awareness, status, activeUsers, reconnect } = useCollaboration({
    roomCode: normalizedRoomCode,
    username: user?.username || '',
    isHost,
    initialReadOnly: Boolean(room?.readOnly),
    enabled: Boolean(room && user && !error),
    sessionVersion,
    onControlEvent: handleControlEvent,
  });

  useEffect(() => {
    if (!yMeta) return;

    const syncFromMeta = () => {
      const metaLang = yMeta.get('language');
      if (typeof metaLang === 'string' && isSupportedLanguage(metaLang)) {
        setLanguage(metaLang);
      }
    };

    syncFromMeta();
    yMeta.observe(syncFromMeta);
    return () => {
      yMeta.unobserve(syncFromMeta);
    };
  }, [yMeta]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleLanguageChange = useCallback(
    (newLanguage: SupportedLanguage) => {
      setLanguage(newLanguage);
      if (yDoc && yMeta) {
        yDoc.transact(() => {
          yMeta.set('language', newLanguage);
        });
      }
      roomService.updateLanguage(normalizedRoomCode, newLanguage).catch(() => {
        // Non-blocking DB sync
      });
    },
    [yDoc, yMeta, normalizedRoomCode]
  );

  const handleToggleLock = useCallback(async () => {
    try {
      const updated = await roomService.setLock(normalizedRoomCode, !locked);
      setLocked(updated.locked);
    } catch {
      setNotice('Failed to update room lock');
    }
  }, [normalizedRoomCode, locked]);

  const handleToggleReadOnly = useCallback(async () => {
    try {
      const updated = await roomService.setReadOnly(normalizedRoomCode, !readOnly);
      setReadOnly(updated.readOnly);
    } catch {
      setNotice('Failed to update editing mode');
    }
  }, [normalizedRoomCode, readOnly]);

  const handleDeleteRoom = useCallback(async () => {
    if (!window.confirm('Delete this room and all history for everyone?')) return;
    try {
      await roomService.deleteRoom(normalizedRoomCode);
      navigate('/dashboard', { replace: true });
    } catch {
      setNotice('Failed to delete room');
    }
  }, [normalizedRoomCode, navigate]);

  const handleRunCode = useCallback(async () => {
    if (!yText) return;
    setRunning(true);
    setRunError('');
    setSidebarOpen(true);
    setActiveTab('output');
    try {
      const res = await executionService.executeCode(
        normalizedRoomCode,
        language,
        yText.toString(),
        stdin
      );
      setRunResult(res);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setRunError(e.response?.data?.error || 'Code execution failed');
    } finally {
      setRunning(false);
    }
  }, [normalizedRoomCode, yText, language, stdin]);

  const handleApproveFix = useCallback(
    (fixedCode: string) => {
      if (!yDoc || !yText) return;
      applyMinimalTextDiff(yDoc, yText, fixedCode);
      setNotice('AI fix applied to shared document');
    },
    [yDoc, yText]
  );

  const handleDownloadCode = useCallback(() => {
    if (!yText) return;
    const ext = LANGUAGE_CONFIG[language].extension;
    const blob = new Blob([yText.toString()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${room?.name || normalizedRoomCode}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [yText, language, room?.name, normalizedRoomCode]);

  const handleLeaveRoom = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  if (loadingRoom && !error) {
    return (
      <div className="min-h-screen bg-[var(--pc-bg)]">
        <Navbar backTo={{ label: 'Workspace', to: '/dashboard' }} />
        <div className="flex items-center justify-center h-[calc(100vh-56px)]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 border-2 border-[var(--pc-amber)] border-t-transparent rounded-full animate-spin" />
            <p className="text-[var(--pc-text-secondary)] font-mono-code text-xs">Loading room {normalizedRoomCode}...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--pc-bg)]">
        <Navbar backTo={{ label: 'Workspace', to: '/dashboard' }} />
        <div className="flex items-center justify-center h-[calc(100vh-56px)] px-4">
          <div className="pc-panel rounded-2xl p-6 max-w-md w-full text-center space-y-4">
            <p className="text-sm text-[var(--pc-danger-text)]">{error}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl bg-[var(--pc-amber)] text-[var(--pc-amber-ink)] font-semibold text-xs hover:bg-[var(--pc-amber-hover)] transition-colors"
            >
              Back to Workspace
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canEdit = !readOnly || isHost;
  const statusBadge = STATUS_DOT[status] || STATUS_DOT.disconnected;

  const TABS = [
    { key: 'people' as const, label: 'Room', icon: SlidersHorizontal },
    { key: 'output' as const, label: 'Run', icon: Terminal },
    { key: 'ai' as const, label: 'AI', icon: Sparkles },
    { key: 'chat' as const, label: 'Chat', icon: MessageSquare },
    { key: 'history' as const, label: 'History', icon: History },
  ];

  return (
    <div className="h-screen flex flex-col bg-[var(--pc-bg)] text-[var(--pc-text)]">
      <Navbar
        backTo={{ label: 'Rooms', to: '/dashboard' }}
        centerSlot={
          <div className="flex items-center gap-2.5 px-3 py-1 rounded-full bg-[var(--pc-surface-1)] border border-[var(--pc-border)]">
            <span className={`w-2 h-2 rounded-full ${statusBadge.color}`} />
            <span className="font-display text-xs font-medium text-[var(--pc-text)] max-w-[180px] truncate">
              {room?.name}
            </span>
            <span className="text-[var(--pc-text-muted)]">·</span>
            <code className="font-mono-code text-[11px] text-[var(--pc-amber)] tracking-wider">
              {normalizedRoomCode}
            </code>
          </div>
        }
      />

      {notice && (
        <div className="bg-[var(--pc-amber)]/15 border-b border-[var(--pc-amber)]/30 px-4 py-1.5 text-xs font-mono-code text-[var(--pc-text)] text-center shrink-0">
          {notice}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        <div className="flex-1 p-3 sm:p-3.5 flex flex-col min-w-0 min-h-0">
          <div className="flex items-center justify-between mb-2.5 gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={handleRunCode}
                disabled={!LANGUAGE_CONFIG[language].runnable || running || !yText}
                className="px-3 py-1.5 rounded-lg bg-[var(--pc-sage)] hover:brightness-110 disabled:bg-[var(--pc-surface-2)] disabled:text-[var(--pc-text-muted)] text-[var(--pc-sage-ink)] text-xs font-semibold transition-all inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{running ? 'Running...' : 'Run'}</span>
              </button>

              <button
                onClick={() => {
                  setSidebarOpen(true);
                  setActiveTab('ai');
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Debug</span>
              </button>

              <select
                value={language}
                disabled={!isHost && readOnly}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                aria-label="Room language"
                className="bg-[var(--pc-surface-1)] text-[var(--pc-text)] font-mono-code text-xs px-2.5 py-1.5 rounded-lg border border-[var(--pc-border)] focus:border-[var(--pc-amber)] focus:outline-none transition-colors disabled:opacity-60"
              >
                {Object.entries(LANGUAGE_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}{config.runnable ? '' : ' (editor)'}
                  </option>
                ))}
              </select>

              <button
                onClick={handleDownloadCode}
                title={`Download .${LANGUAGE_CONFIG[language].extension}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--pc-surface-1)] hover:bg-[var(--pc-surface-2)] border border-[var(--pc-border)] text-xs font-mono-code text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.{LANGUAGE_CONFIG[language].extension}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono-code text-[var(--pc-text-secondary)]">
                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.color}`} />
                {statusBadge.label}
              </span>

              <button
                onClick={() => setSidebarOpen((v) => !v)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pc-surface-1)] hover:bg-[var(--pc-surface-2)] text-[var(--pc-text)] border border-[var(--pc-border)] inline-flex items-center gap-1.5 transition-colors"
                title={sidebarOpen ? 'Hide inspector panel' : 'Show inspector panel'}
              >
                {sidebarOpen ? (
                  <PanelRightClose className="w-3.5 h-3.5 text-[var(--pc-text-secondary)]" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5 text-[var(--pc-amber)]" />
                )}
                <span className="lg:hidden">{sidebarOpen ? 'Hide' : 'Panel'}</span>
              </button>
            </div>
          </div>

          {yText && awareness ? (
            <CollaborativeEditor
              yText={yText}
              awareness={awareness}
              language={language}
              readOnly={!canEdit}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center border border-[var(--pc-border)] rounded-xl bg-[var(--pc-surface-code)]">
              <div className="w-6 h-6 border-2 border-[var(--pc-amber)] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {sidebarOpen && (
          <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-[var(--pc-border)] bg-[var(--pc-bg-elevated)] p-3 flex flex-col gap-3 overflow-y-auto shrink-0 max-h-[50vh] lg:max-h-none">
            <div className="grid grid-cols-5 gap-1 bg-[var(--pc-surface-1)] border border-[var(--pc-border)] p-1 rounded-xl text-[11px]">
              {TABS.map(({ key, label, icon: Icon }) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`relative py-1.5 rounded-lg font-medium transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 ${
                      isActive ? 'text-[var(--pc-amber-ink)]' : 'text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="editor-sidebar-tab"
                        className="absolute inset-0 rounded-lg bg-[var(--pc-amber)]"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <Icon className="w-3 h-3 relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'people' && (
              <>
                <RoomControls
                  roomCode={normalizedRoomCode}
                  roomName={room?.name || ''}
                  language={language}
                  status={status}
                  isHost={isHost}
                  locked={locked}
                  readOnly={readOnly}
                  onLanguageChange={handleLanguageChange}
                  onReconnect={reconnect}
                  onDownloadCode={handleDownloadCode}
                  onToggleLock={handleToggleLock}
                  onToggleReadOnly={handleToggleReadOnly}
                  onDeleteRoom={handleDeleteRoom}
                  onLeaveRoom={handleLeaveRoom}
                />
                <ActiveUsersPanel
                  users={activeUsers}
                  currentUsername={user?.username || ''}
                />
              </>
            )}

            {activeTab === 'output' && (
              <OutputPanel
                language={language}
                stdin={stdin}
                onStdinChange={setStdin}
                running={running}
                result={runResult}
                error={runError}
                onRun={handleRunCode}
              />
            )}

            {activeTab === 'ai' && (
              <DebugAgentPanel
                roomCode={normalizedRoomCode}
                language={language}
                stdin={stdin}
                getCode={() => yText?.toString() ?? ''}
                canEdit={canEdit}
                onApproveFix={handleApproveFix}
              />
            )}

            {activeTab === 'chat' && yDoc && yChat && (
              <ChatPanel
                yDoc={yDoc}
                yChat={yChat}
                username={user?.username || 'Anonymous'}
              />
            )}

            {activeTab === 'history' && (
              <HistoryPanel
                roomCode={normalizedRoomCode}
                isHost={isHost}
                onRestored={() => setNotice('Restoring snapshot...')}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
