import api from './api';
import type { Room, CreateRoomRequest, JoinRoomRequest, SnapshotSummary } from '../types';

export const roomService = {
  async createRoom(data: CreateRoomRequest): Promise<Room> {
    const response = await api.post<Room>('/rooms', data);
    return response.data;
  },

  async joinRoom(data: JoinRoomRequest): Promise<Room> {
    const response = await api.post<Room>('/rooms/join', data);
    return response.data;
  },

  async getRoomByCode(roomCode: string): Promise<Room> {
    const response = await api.get<Room>(`/rooms/${roomCode}`);
    return response.data;
  },

  async getUserRooms(): Promise<Room[]> {
    const response = await api.get<Room[]>('/rooms');
    return response.data;
  },

  async getWsTicket(roomCode: string): Promise<string> {
    const response = await api.post<{ ticket: string }>(`/rooms/${roomCode}/ws-ticket`);
    return response.data.ticket;
  },

  async deleteRoom(roomCode: string): Promise<void> {
    await api.delete(`/rooms/${roomCode}`);
  },

  async leaveRoom(roomCode: string): Promise<void> {
    await api.delete(`/rooms/${roomCode}/leave`);
  },

  async setLock(roomCode: string, locked: boolean): Promise<Room> {
    const response = await api.patch<Room>(`/rooms/${roomCode}/lock`, { locked });
    return response.data;
  },

  async setReadOnly(roomCode: string, readOnly: boolean): Promise<Room> {
    const response = await api.patch<Room>(`/rooms/${roomCode}/read-only`, { readOnly });
    return response.data;
  },

  async updateLanguage(roomCode: string, language: string): Promise<void> {
    await api.patch(`/rooms/${roomCode}/language`, { language });
  },

  async getSnapshots(roomCode: string): Promise<SnapshotSummary[]> {
    const response = await api.get<SnapshotSummary[]>(`/rooms/${roomCode}/snapshots`);
    return response.data;
  },

  async restoreSnapshot(roomCode: string, snapshotId: number): Promise<void> {
    await api.post(`/rooms/${roomCode}/snapshots/${snapshotId}/restore`);
  },
};
