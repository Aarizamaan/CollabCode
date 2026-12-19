import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { roomService } from '../services/roomService';
import { LANGUAGE_CONFIG, isSupportedLanguage, type Room } from '../types';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    roomService
      .getUserRooms()
      .then((userRooms) => {
        if (active) setRooms(userRooms);
      })
      .catch((err) => {
        console.error('Failed to load rooms:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!newRoomName.trim()) return;

    try {
      const room = await roomService.createRoom({ name: newRoomName.trim() });
      setNewRoomName('');
      navigate(`/room/${room.roomCode}`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Failed to create room');
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!joinCode.trim()) return;

    try {
      const room = await roomService.joinRoom({ roomCode: joinCode.trim().toUpperCase() });
      setJoinCode('');
      navigate(`/room/${room.roomCode}`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Failed to join room');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">
            Welcome back, {user?.username}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Create or join a room to start collaborating
          </p>
        </div>

        {error && (
          <div className="bg-red-950/50 border border-red-900/50 text-red-400 text-sm px-4 py-2.5 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h2 className="text-base font-semibold text-white mb-3">Create Room</h2>
            <form onSubmit={handleCreateRoom} className="flex gap-2">
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Room name"
                required
                maxLength={100}
                className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none transition-all placeholder-gray-600"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
              >
                Create
              </button>
            </form>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h2 className="text-base font-semibold text-white mb-3">Join Room</h2>
            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter room code"
                required
                maxLength={20}
                className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none transition-all placeholder-gray-600 font-mono tracking-wider uppercase"
              />
              <button
                type="submit"
                className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-700 whitespace-nowrap"
              >
                Join
              </button>
            </form>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Your Rooms</h2>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : rooms.length === 0 ? (
            <div className="text-center py-12 bg-gray-900 border border-gray-800 rounded-xl">
              <svg className="w-12 h-12 text-gray-700 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <p className="text-gray-500 text-sm">No rooms yet. Create one to get started!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {rooms.map((room) => {
                const langLabel = isSupportedLanguage(room.language)
                  ? LANGUAGE_CONFIG[room.language].label
                  : room.language;
                return (
                  <button
                    key={room.id}
                    onClick={() => navigate(`/room/${room.roomCode}`)}
                    className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-left hover:border-gray-700 hover:bg-gray-900/80 transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-white group-hover:text-indigo-400 transition-colors truncate">
                        {room.name}
                      </h3>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-gray-800 text-gray-300 shrink-0">
                        {langLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <code className="text-xs text-gray-500 font-mono">{room.roomCode}</code>
                      <span className="text-xs text-gray-600">
                        {room.participants.length} member{room.participants.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
