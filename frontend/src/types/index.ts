export interface User {
  userId: number;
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
  locked: boolean;
  readOnly: boolean;
}

export interface CreateRoomRequest {
  name: string;
}

export interface JoinRoomRequest {
  roomCode: string;
}

export interface UserPresence {
  clientId: number;
  username: string;
  color: string;
  isHost: boolean;
  online: boolean;
}

export interface ChatMessage {
  id: string;
  username: string;
  text: string;
  timestamp: number;
}

export interface SnapshotSummary {
  id: number;
  language: SupportedLanguage;
  createdBy: string | null;
  label: string | null;
  createdAt: string;
}

export interface ExecutionResult {
  status: string;
  stdout: string;
  stderr: string;
  compilerOutput: string;
  exitCode: number;
  executionTimeMs: number;
}

export interface DebugAgentResult {
  verified: boolean;
  attempts: number;
  reasoning: string;
  fixedCode: string;
  initialRun: ExecutionResult;
  verifiedRun: ExecutionResult | null;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export type SupportedLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'c'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'swift'
  | 'ruby'
  | 'php'
  | 'sql'
  | 'bash'
  | 'kotlin'
  | 'html'
  | 'css'
  | 'json'
  | 'markdown'
  | 'yaml';

export interface LanguageMetadata {
  label: string;
  monacoId: string;
  extension: string;
  runnable: boolean;
}

export const LANGUAGE_CONFIG: Record<SupportedLanguage, LanguageMetadata> = {
  javascript: { label: 'JavaScript', monacoId: 'javascript', extension: 'js', runnable: true },
  typescript: { label: 'TypeScript', monacoId: 'typescript', extension: 'ts', runnable: true },
  python: { label: 'Python', monacoId: 'python', extension: 'py', runnable: true },
  java: { label: 'Java', monacoId: 'java', extension: 'java', runnable: true },
  cpp: { label: 'C++', monacoId: 'cpp', extension: 'cpp', runnable: true },
  c: { label: 'C', monacoId: 'c', extension: 'c', runnable: true },
  csharp: { label: 'C#', monacoId: 'csharp', extension: 'cs', runnable: true },
  go: { label: 'Go', monacoId: 'go', extension: 'go', runnable: true },
  rust: { label: 'Rust', monacoId: 'rust', extension: 'rs', runnable: true },
  swift: { label: 'Swift', monacoId: 'swift', extension: 'swift', runnable: true },
  ruby: { label: 'Ruby', monacoId: 'ruby', extension: 'rb', runnable: true },
  php: { label: 'PHP', monacoId: 'php', extension: 'php', runnable: true },
  sql: { label: 'SQL (SQLite)', monacoId: 'sql', extension: 'sql', runnable: true },
  bash: { label: 'Bash', monacoId: 'shell', extension: 'sh', runnable: true },
  kotlin: { label: 'Kotlin', monacoId: 'kotlin', extension: 'kt', runnable: false },
  html: { label: 'HTML', monacoId: 'html', extension: 'html', runnable: false },
  css: { label: 'CSS', monacoId: 'css', extension: 'css', runnable: false },
  json: { label: 'JSON', monacoId: 'json', extension: 'json', runnable: false },
  markdown: { label: 'Markdown', monacoId: 'markdown', extension: 'md', runnable: false },
  yaml: { label: 'YAML', monacoId: 'yaml', extension: 'yml', runnable: false },
};

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return value in LANGUAGE_CONFIG;
}
