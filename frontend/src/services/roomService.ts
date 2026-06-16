import api from './api';
import type { Room, CreateRoomRequest, JoinRoomRequest } from '../types';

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
};
