import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
      <div className="min-h-screen bg-gray-950">
        <Navbar />
        <div className="flex items-center justify-center h-[calc(100vh-56px)]">
          <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">Loading room...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950">
        <Navbar />
        <div className="flex items-center justify-center h-[calc(100vh-56px)]">
          <div className="text-center">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-indigo-400 hover:text-indigo-300 text-sm transition-colors"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canEdit = !readOnly || isHost;

  return (
    <div className="h-screen flex flex-col bg-gray-950">
      <Navbar />

      {notice && (
        <div className="bg-indigo-950/80 border-b border-indigo-800/60 px-4 py-1.5 text-xs text-indigo-200 text-center">
          {notice}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        <div className="flex-1 p-3 flex flex-col min-w-0 min-h-0">
          <div className="flex items-center justify-between mb-2 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs text-gray-400 truncate lg:hidden">{room?.name}</span>
              <button
                onClick={handleRunCode}
                disabled={!LANGUAGE_CONFIG[language].runnable || running || !yText}
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-medium transition-colors"
              >
                {running ? 'Running...' : '▶ Run'}
              </button>
              <button
                onClick={() => {
                  setSidebarOpen(true);
                  setActiveTab('ai');
                }}
                className="px-3 py-1 rounded bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-medium transition-colors"
              >
                AI Debug
              </button>
            </div>
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="text-xs px-2.5 py-1 rounded bg-gray-800 text-gray-200 border border-gray-700 lg:hidden"
            >
              {sidebarOpen ? 'Hide Panel' : 'Room Panel'}
            </button>
          </div>

          {yText && awareness ? (
            <CollaborativeEditor
              yText={yText}
              awareness={awareness}
              language={language}
              readOnly={!canEdit}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center border border-gray-800 rounded-lg bg-gray-900/40">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {sidebarOpen && (
          <div className="w-full lg:w-88 border-t lg:border-t-0 lg:border-l border-gray-800 p-3 flex flex-col gap-3 overflow-y-auto shrink-0 max-h-[50vh] lg:max-h-none">
            <div className="grid grid-cols-5 gap-1 bg-gray-900 border border-gray-800 p-1 rounded-lg text-[11px]">
              {(
                [
                  ['people', 'Room'],
                  ['output', 'Run'],
                  ['ai', 'AI'],
                  ['chat', 'Chat'],
                  ['history', 'History'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  onClick={() => setActiveTab(tabKey)}
                  className={`py-1 rounded font-medium transition-colors ${
                    activeTab === tabKey
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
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
          </div>
        )}
      </div>
    </div>
  );
}
