# API Documentation

Base URL: `/api` (proxied to backend in development and Docker/Caddy, or configured via `VITE_API_BASE_URL`).

## Public Endpoints
- `GET /api/health` — Returns `{ "status": "ok", "timestamp": "..." }`.
- `POST /api/auth/register` — `{ username, email, password }` → `{ token, username, email, userId }`.
- `POST /api/auth/login` — `{ username, password }` → `{ token, username, email, userId }` (`401` on invalid credentials).
- `POST /api/auth/google` — `{ credential }` (Google ID token) → `{ token, username, email, userId }`.

## Authenticated Room Endpoints (`Authorization: Bearer <JWT>`)
- `POST /api/rooms` — Create room (`{ name }`).
- `POST /api/rooms/join` — Join room by code (`{ roomCode }`). Returns `403` if locked.
- `GET /api/rooms` — List rooms the user participates in.
- `GET /api/rooms/{roomCode}` — Get room details (members only).
- `DELETE /api/rooms/{roomCode}` — Delete room and disconnect sessions (host only).
- `DELETE /api/rooms/{roomCode}/leave` — Leave room (non-host members).
- `PATCH /api/rooms/{roomCode}/lock` — `{ locked: boolean }` (host only).
- `PATCH /api/rooms/{roomCode}/read-only` — `{ readOnly: boolean }` (host only).
- `PATCH /api/rooms/{roomCode}/language` — `{ language: string }` (members; host only when `readOnly`).
- `GET /api/rooms/{roomCode}/snapshots` — List up to 25 recent snapshots (members only).
- `POST /api/rooms/{roomCode}/snapshots/{id}/restore` — Restore snapshot and notify room (host only).
- `POST /api/rooms/{roomCode}/ws-ticket` — Issue 30s single-use WebSocket ticket `{ ticket }` (members only).

## Execution & AI Endpoints (Room Membership Required, Rate-Limited)
- `POST /api/rooms/execute` — `{ roomCode, language, code, stdin }` → `{ status, stdout, stderr, compilerOutput, exitCode, executionTimeMs }`.
- `POST /api/agent/ask` — `{ roomCode, question, language, code }` → `{ answer }`.
- `POST /api/agent/debug` — `{ roomCode, language, code, stdin, issueDescription }` → `202 Accepted` `{ jobId, status }`.
- `GET /api/agent/debug/{jobId}` — Poll debug job `{ jobId, status, result, error }`.
