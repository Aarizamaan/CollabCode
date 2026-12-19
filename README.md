# CollabCode — Real-Time Collaborative Code Editor & AI Debug Agent

A full-stack real-time collaborative code editor built with **React 19**, **TypeScript**, **Monaco Editor**, **Yjs CRDTs**, **Spring Boot 3.3**, **PostgreSQL**, **Wandbox**, and **Google Gemini**.

---

## Core Features

- **Real-Time CRDT Editing**: Conflict-free collaborative editing over a **single binary WebSocket** (`/ws/yjs/{roomCode}`) using `Y.Doc` (`Y.Text`, `Y.Map`, `Y.Array`) and `y-monaco`.
- **Convergent Sync (`YjsRoom`)**: Server maintains an in-memory base state + ordered update log with client ack-based compaction, lossless `CCY1` persistence, offline-edit recovery on reconnect, and periodic/shutdown PostgreSQL flushes.
- **Live Cursors & Presence**: Named, color-coded remote cursors, selections, and multi-tab-safe active user lists powered by `y-protocols/awareness`.
- **Room Chat & Version History**: Synced room chat (`Y.Array`) and timestamped snapshots in PostgreSQL with host-triggered restore.
- **Host Controls**: Server-enforced host-only editing (`readOnly`), room locking (`locked`), room deletion, and 48-hour inactivity cleanup.
- **Code Execution (Wandbox)**: Run 14 languages (`javascript`, `typescript`, `python`, `java`, `cpp`, `c`, `csharp`, `go`, `rust`, `swift`, `ruby`, `php`, `sql`, `bash`) with custom stdin, plus 6 editor-only languages (`kotlin`, `html`, `css`, `json`, `markdown`, `yaml`).
- **Ask AI & Closed-Loop Gemini Debug Agent**: Executes broken code in Wandbox, sends real compiler/stderr output to Google Gemini, re-runs proposed fixes in Wandbox up to 3 rounds to verify they compile/pass, and applies minimal diffs only after human **Approve**.
- **Authentication & Security**: BCrypt + stateless JWT, native **Sign in with Google** (`POST /api/auth/google`), single-use WebSocket handshake tickets (`POST /api/rooms/{code}/ws-ticket`), strict membership checks on REST and WebSocket handshakes, and sliding-window rate limits.

---

## Architecture Overview

```text
Browser SPA (React 19 · TypeScript · Monaco · Yjs + Awareness)
  │
  ├── Binary WebSocket  /ws/yjs/{roomCode}?ticket=...
  │     └── YjsHandshakeInterceptor ──► YjsWebSocketHandler ──► YjsRoomManager (YjsRoom base + log)
  │
  └── REST  /api/*  (JWT Bearer)
        └── Spring Boot 3.3 (Java 21 · Flyway · Actuator)
              ├── AuthController (Register · Login · Google ID Token)
              ├── RoomController (Rooms · Tickets · Host Controls · Snapshots)
              ├── ExecutionController ──► Wandbox Sandbox
              ├── AgentController ──────► Google Gemini + Wandbox Debug Loop
              └── PostgreSQL (Neon / Local)
```

---

## Local Development

### Prerequisites
- **Java 21+** and **Maven 3.9+**
- **Node.js 22+** and npm
- **PostgreSQL 14+** (or Docker)

### 1. Environment Variables
Copy `.env.example` to `.env` (or export variables directly):

```bash
cp .env.example .env
# Generate a strong JWT secret:
openssl rand -base64 48
```

### 2. Backend

```bash
cd backend
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/collabeditor
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=your_db_password
export JWT_SECRET=$(openssl rand -base64 48)
mvn spring-boot:run
```

Flyway runs database migrations automatically from `backend/src/main/resources/db/migration/`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` and `/ws` to `http://localhost:8080` cleanly.

---

## Testing

```bash
# Backend unit, integration, and WebSocket tests (H2 in-memory DB)
cd backend && mvn test

# Cross-stack E2E test (real Node Yjs clients against real Java server)
cd backend && mvn test -Dtest=YjsRelayE2ETest -De2e=true

# Frontend lint, type-check, unit tests, and production build
cd frontend && npm run lint && npx tsc -b && npm test && npm run build
```

---

## Deployment (\$0 Production Stack)

### Option 1: Oracle Cloud Always Free VM + Neon Postgres (Recommended, 24/7 No Sleep)
1. Provision a free PostgreSQL database on [Neon](https://neon.tech).
2. On an Oracle Cloud Always Free VM (with Docker + Docker Compose installed and ports 80/443 open), clone this repo, copy `.env.example` to `.env`, set `APP_DOMAIN`, `SPRING_DATASOURCE_*`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`, and `GEMINI_API_KEY`, then run:
   ```bash
   docker compose up -d --build
   ```
   Caddy automatically provisions HTTPS/WSS certificates and serves the frontend and `/api` + `/ws` on the same origin.

For local full-stack testing with a containerized Postgres instance:
```bash
docker compose --profile local-db up -d --build
```

### Option 2: Vercel (Frontend) + Render Free (Docker Backend) + Neon
- Deploy `backend/` with [render.yaml](render.yaml).
- Deploy `frontend/` to Vercel (uses [frontend/vercel.json](frontend/vercel.json)) with `VITE_API_BASE_URL`, `VITE_WS_BASE_URL`, and `VITE_GOOGLE_CLIENT_ID`.
- Note: Render's free tier sleeps after ~15 minutes of inactivity; the frontend automatically pings `/api/health` and displays a wake-up banner during cold starts.

---

## Known Limitations
- **Single backend instance**: Active `YjsRoom` update logs and rate-limit buckets live in JVM memory; horizontal multi-instance scaling requires externalizing room pub/sub and tickets to Redis.
- **Persistence crash window**: Dirty room updates flush to PostgreSQL every 60s, on last-client disconnect, and on graceful shutdown; an abrupt JVM crash can lose up to 60 seconds of un-flushed edits.
- **Public Wandbox sandbox**: Code execution relies on Wandbox's public compilers and availability.
- **Single file per room**: Rooms hold one collaborative code file (plus chat and version history).

---

## Documentation
- [API Documentation](docs/api-documentation.md)
- [WebSocket Wire Protocol](docs/websocket-events.md)
- [Architecture Diagram](docs/architecture-diagram.md)

## License
MIT — see [LICENSE](LICENSE).
