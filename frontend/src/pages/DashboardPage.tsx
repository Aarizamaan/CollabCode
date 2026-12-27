import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, FolderCode, Hash, Lock, Plus, Shield, Users } from 'lucide-react';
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
    <div className="min-h-screen bg-[#090A0D] text-[#F2EFE9] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Workspace Command Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-7 border-b border-white/[0.08]">
          <div>
            <div className="font-mono-code text-[11px] uppercase tracking-[0.18em] text-[#E8A23B] mb-1.5">
              Workspace
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em]">
              Welcome back,{' '}
              <span className="font-editorial italic font-normal text-[#E8A23B]">
                {user?.username}
              </span>
            </h1>
            <p className="text-[#9499A6] text-sm mt-1">
              Spin up a shared room or enter an 8-character invite code.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111318] border border-white/[0.08] font-mono-code text-xs text-[#9499A6] self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-[#34D399]" />
            <span>{rooms.length} active room{rooms.length !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {error && (
          <div className="bg-[#F25F5C]/10 border border-[#F25F5C]/30 text-[#FECACA] text-xs px-4 py-3 rounded-xl mb-6">
            {error}
          </div>
        )}

        {/* Create & Join Action Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <div className="pc-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-semibold text-[#F2EFE9] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#E8A23B]" /> Create New Room
              </h2>
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-[#5C6270]">
                48h auto-expiry
              </span>
            </div>
            <form onSubmit={handleCreateRoom} className="flex gap-2">
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="e.g. api-debug-session"
                required
                maxLength={100}
                className="flex-1 bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#E8A23B] focus:outline-none focus:ring-1 focus:ring-[#E8A23B]/40 transition-all placeholder-[#5C6270]"
              />
              <button
                type="submit"
                className="bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Create
              </button>
            </form>
          </div>

          <div className="pc-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-semibold text-[#F2EFE9] flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#34D399]" /> Join via Invite Code
              </h2>
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-[#5C6270]">
                8-char code
              </span>
            </div>
            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="HK6KYYL9"
                required
                maxLength={20}
                className="flex-1 bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]/35 transition-all placeholder-[#5C6270] font-mono-code tracking-wider uppercase"
              />
              <button
                type="submit"
                className="bg-[#171A21] hover:bg-[#1f242e] text-[#F2EFE9] px-4 py-2.5 rounded-xl text-xs font-medium transition-colors border border-white/[0.1] whitespace-nowrap"
              >
                Join Room
              </button>
            </form>
          </div>
        </div>

        {/* Rooms Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#F2EFE9]">Your Rooms</h2>
            <span className="font-mono-code text-[11px] text-[#5C6270]">
              Click any tile to launch editor
            </span>
          </div>

          {loading ? (
            <div className="py-16 flex justify-center">
              <div className="w-6 h-6 border-2 border-[#E8A23B] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : rooms.length === 0 ? (
            <div className="pc-panel rounded-2xl py-14 px-6 text-center">
              <FolderCode className="w-10 h-10 text-[#5C6270] mx-auto mb-3" />
              <p className="text-sm text-[#D6D3CC] font-medium">No collaborative rooms yet</p>
              <p className="text-xs text-[#7D8494] mt-1">
                Create your first room above or join a teammate using their 8-character code.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {rooms.map((room, idx) => {
                const langMeta = isSupportedLanguage(room.language)
                  ? LANGUAGE_CONFIG[room.language]
                  : null;
                const langLabel = langMeta ? langMeta.label : room.language;
                const isHost = room.ownerUsername === user?.username;

                return (
                  <motion.button
                    key={room.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
                    onClick={() => navigate(`/room/${room.roomCode}`)}
                    className="pc-panel rounded-2xl p-4 text-left hover:border-[#E8A23B]/40 hover:bg-[#14171F] transition-all group flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#F2EFE9] group-hover:text-[#E8A23B] transition-colors truncate">
                          {room.name}
                        </h3>
                        <ArrowUpRight className="w-4 h-4 text-[#5C6270] group-hover:text-[#E8A23B] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-code px-2 py-0.5 rounded-md bg-[#090A0D] border border-white/[0.08] text-[#D6D3CC]">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              langMeta?.runnable ? 'bg-[#34D399]' : 'bg-[#7D8494]'
                            }`}
                          />
                          {langLabel}
                        </span>
                        {isHost && (
                          <span className="text-[10px] font-mono-code uppercase px-1.5 py-0.5 rounded bg-[#E8A23B]/15 text-[#E8A23B] border border-[#E8A23B]/25">
                            Host
                          </span>
                        )}
                        {room.locked && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-[#F25F5C]/12 text-[#FECACA] border border-[#F25F5C]/25">
                            <Lock className="w-2.5 h-2.5" /> Locked
                          </span>
                        )}
                        {room.readOnly && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-200 border border-amber-500/25">
                            <Shield className="w-2.5 h-2.5" /> Read-only
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                      <code className="text-xs font-mono-code text-[#9499A6] tracking-wider">
                        {room.roomCode}
                      </code>
                      <span className="inline-flex items-center gap-1 text-xs text-[#7D8494]">
                        <Users className="w-3.5 h-3.5" />
                        {room.participants.length}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
