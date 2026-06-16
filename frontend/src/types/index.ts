export interface User {
  id: number;
  username: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  email: string;
  userId: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface Room {
  id: number;
  roomCode: string;
  name: string;
  ownerUsername: string;
  ownerId: number;
  createdAt: string;
  participants: string[];
  language: SupportedLanguage;
}

export interface CreateRoomRequest {
  name: string;
}

export interface JoinRoomRequest {
  roomCode: string;
}

export interface UserPresence {
  userId: number;
  username: string;
  online: boolean;
}

export interface RoomState {
  roomCode: string;
  language: SupportedLanguage;
}

export interface UserJoinedEvent {
  username: string;
  language: SupportedLanguage;
}

export interface LanguageChangeEvent {
  language: SupportedLanguage;
  changedBy: string;
}

export type SupportedLanguage = 'cpp' | 'java' | 'python' | 'javascript';

export const LANGUAGE_CONFIG: Record<SupportedLanguage, { label: string; monacoId: string }> = {
  cpp: { label: 'C++', monacoId: 'cpp' },
  java: { label: 'Java', monacoId: 'java' },
  python: { label: 'Python', monacoId: 'python' },
  javascript: { label: 'JavaScript', monacoId: 'javascript' },
};

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return value in LANGUAGE_CONFIG;
}
