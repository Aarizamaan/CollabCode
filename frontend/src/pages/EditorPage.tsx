import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { CollaborativeEditor } from '../components/CollaborativeEditor';
import { ActiveUsersPanel } from '../components/ActiveUsersPanel';
import { RoomControls } from '../components/RoomControls';
import { useCollaboration } from '../hooks/useCollaboration';
import { usePresence } from '../hooks/usePresence';
import { useAuth } from '../contexts/AuthContext';
import { useWebSocket } from '../contexts/WebSocketContext';
import { roomService } from '../services/roomService';
import {
  isSupportedLanguage,
  type LanguageChangeEvent,
  type Room,
  type RoomState,
  type SupportedLanguage,
  type UserJoinedEvent,
} from '../types';

function applyRoomLanguage(
  nextLanguage: string,
  source: string,
  setLanguage: (language: SupportedLanguage) => void
) {
  if (!isSupportedLanguage(nextLanguage)) {
    console.warn(`[Language] Ignored invalid language from ${source}:`, nextLanguage);
    return;
  }
  setLanguage(nextLanguage);
  console.log(`[Language] Applied from ${source}:`, nextLanguage);
}

export function EditorPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { stompClient, connected: stompConnected, publish } = useWebSocket();

  const [room, setRoom] = useState<Room | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [error, setError] = useState('');
  const { yText, connected: yjsConnected } = useCollaboration(roomCode || '');
  const { activeUsers } = usePresence(roomCode || '');

  // Load room details and restore language from persisted room state
  useEffect(() => {
    if (!roomCode) return;

    const loadRoom = async () => {
      try {
        const roomData = await roomService.joinRoom({ roomCode });
        setRoom(roomData);
        applyRoomLanguage(roomData.language, 'room join (REST)', setLanguage);
        console.log('[Language] Stored in room after join:', roomData.language);
      } catch (err: unknown) {
        const error = err as { response?: { data?: { error?: string } } };
        setError(error.response?.data?.error || 'Failed to load room');
      } finally {
        setLoadingRoom(false);
      }
    };

    loadRoom();
  }, [roomCode]);

  // Subscribe to STOMP room events for live language sync
  useEffect(() => {
    if (!stompClient || !stompConnected || !roomCode) return;

    const roomStateSub = stompClient.subscribe(
      `/topic/room/${roomCode}/room-state`,
      (message) => {
        try {
          const data: RoomState = JSON.parse(message.body);
          if (data.language) {
            applyRoomLanguage(data.language, 'room-state (STOMP)', setLanguage);
            console.log('[Language] Room state synchronized:', data);
          }
        } catch (e) {
          console.error('[Language] Failed to parse room-state:', e);
        }
      }
    );

    const languageSub = stompClient.subscribe(
      `/topic/room/${roomCode}/language`,
      (message) => {
        try {
          const data: LanguageChangeEvent = JSON.parse(message.body);
          if (data.language) {
            applyRoomLanguage(data.language, 'language-change (STOMP)', setLanguage);
            console.log('[Language] Change broadcast received:', data);
          }
        } catch (e) {
          console.error('[Language] Failed to parse language-change:', e);
        }
      }
    );

    const userJoinedSub = stompClient.subscribe(
      `/topic/room/${roomCode}/user-joined`,
      (message) => {
        try {
          const data: UserJoinedEvent = JSON.parse(message.body);
          console.log('[Language] user-joined event:', data);
          if (data.language) {
            applyRoomLanguage(data.language, 'user-joined (STOMP)', setLanguage);
          }
        } catch (e) {
          console.error('[Language] Failed to parse user-joined:', e);
        }
      }
    );

    return () => {
      roomStateSub.unsubscribe();
      languageSub.unsubscribe();
      userJoinedSub.unsubscribe();
    };
  }, [stompClient, stompConnected, roomCode]);

  const handleLanguageChange = useCallback(
    (newLanguage: SupportedLanguage) => {
      console.log('[Language] Local change requested:', newLanguage);
      setLanguage(newLanguage);
      publish(`/app/room/${roomCode}/language`, { language: newLanguage });
    },
    [roomCode, publish]
  );

  const handleLeaveRoom = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  const activeLanguage = language ?? 'javascript';

  if ((loadingRoom || language === null) && !error) {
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

  return (
    <div className="h-screen flex flex-col bg-gray-950">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 p-3 flex flex-col min-w-0">
          <CollaborativeEditor yText={yText} language={activeLanguage} />
        </div>

        <div className="w-64 border-l border-gray-800 p-3 flex flex-col gap-3 overflow-y-auto shrink-0">
          <RoomControls
            roomCode={roomCode || ''}
            roomName={room?.name || ''}
            language={activeLanguage}
            connected={yjsConnected}
            onLanguageChange={handleLanguageChange}
            onLeaveRoom={handleLeaveRoom}
          />

          <ActiveUsersPanel
            users={activeUsers}
            currentUsername={user?.username || ''}
          />
        </div>
      </div>
    </div>
  );
}
