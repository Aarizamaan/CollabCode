# CollabCode — Real-Time Collaborative Code Editor

A production-ready, full-stack real-time collaborative code editor built with **React**, **Spring Boot**, **WebSockets**, and **Yjs CRDTs**.

Multiple users can simultaneously edit code in shared rooms with conflict-free synchronization, real-time presence tracking, and persistent document state.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Why Yjs?](#why-yjs)
- [How CRDT Synchronization Works](#how-crdt-synchronization-works)
- [Concurrent Editing](#concurrent-editing)
- [WebSocket Communication Flow](#websocket-communication-flow)
- [Authentication Flow](#authentication-flow)
- [Persistence Strategy](#persistence-strategy)
- [Scalability Considerations](#scalability-considerations)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                             │
│  React + TypeScript + Monaco Editor + Yjs + Tailwind CSS    │
│                                                             │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────────┐  │
│  │  Yjs Y.Doc   │   │ MonacoBinding│   │  STOMP Client  │  │
│  │  (CRDT)      │◄─►│  (y-monaco)  │   │  (Presence)    │  │
│  └──────┬───────┘   └──────────────┘   └───────┬────────┘  │
│         │                                       │           │
└─────────┼───────────────────────────────────────┼───────────┘
          │ Binary WebSocket                      │ STOMP WebSocket
          │ /ws/yjs/{roomCode}                    │ /ws/stomp
          ▼                                       ▼
┌─────────────────────────────────────────────────────────────┐
│                        Backend                              │
│  Spring Boot 3 + Java 21 + Spring Security + JPA           │
│                                                             │
│  ┌──────────────────┐   ┌────────────────────────────────┐  │
│  │ YjsWebSocket     │   │  STOMP Broker                  │  │
│  │ Handler          │   │  ┌──────────────────────────┐  │  │
│  │ (Binary relay)   │   │  │ PresenceController       │  │  │
│  └──────┬───────────┘   │  │ (join/leave/language)    │  │  │
│         │               │  └──────────────────────────┘  │  │
│         │               └────────────────────────────────┘  │
│         │                                                   │
│  ┌──────▼───────────────────────────────────────────────┐   │
│  │  Services: Auth · Room · Document · Presence         │   │
│  └──────────────────────┬───────────────────────────────┘   │
│                         │                                   │
└─────────────────────────┼───────────────────────────────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │   PostgreSQL    │
                 │ ┌─────────────┐ │
                 │ │ users       │ │
                 │ │ rooms       │ │
                 │ │ participants│ │
                 │ │ snapshots   │ │
                 │ └─────────────┘ │
                 └─────────────────┘
```

### Dual WebSocket Strategy

This project uses **two separate WebSocket connections** for different concerns:

1. **Raw Binary WebSocket** (`/ws/yjs/{roomCode}`) — Dedicated to Yjs CRDT synchronization. Carries binary `Uint8Array` updates between clients. The server acts as a relay, broadcasting updates to all other clients in the same room.

2. **STOMP WebSocket** (`/ws/stomp`) — Used for application-level messaging: presence tracking (who's online), language changes, and room events. STOMP provides pub/sub semantics with topic-based routing.

**Why not use a single WebSocket?** STOMP is a text-oriented protocol and adds framing overhead. Yjs requires raw binary transport for efficient CRDT updates (which can happen on every keystroke). Separating the two avoids serialization overhead and prevents high-frequency CRDT traffic from interfering with application events.

---

## Why Yjs?

[Yjs](https://yjs.dev) was chosen as the collaboration engine for several reasons:

1. **Conflict-Free Replicated Data Type (CRDT)**: Yjs implements CRDTs, which mathematically guarantee that concurrent edits by multiple users will converge to the same state without requiring a central conflict resolution server.

2. **Battle-Tested**: Yjs is the most widely used CRDT library in production, powering editors at companies like Notion, Figma, and JupyterLab.

3. **Monaco Integration**: The `y-monaco` package provides a ready-made binding between Yjs documents and Monaco Editor instances, handling cursor synchronization and text updates.

4. **Efficient Updates**: Yjs transmits only incremental updates (diffs), not the entire document. A single keystroke produces a small binary update (~50-200 bytes), making real-time sync bandwidth-efficient.

5. **Offline Support**: Yjs documents can accumulate changes offline and merge cleanly when reconnecting, which is crucial for handling network interruptions.

---

## How CRDT Synchronization Works

### Conceptual Overview

A CRDT (Conflict-free Replicated Data Type) is a data structure that can be replicated across multiple peers, where each peer can make changes independently, and all peers are guaranteed to converge to the same state.

Yjs specifically implements a **sequence CRDT** for text editing. Here's how it works:

1. **Unique Identity**: Every character inserted into the document gets a unique identifier based on the client ID and a logical clock. This means the same character is never represented differently by different clients.

2. **Causal Ordering**: Operations are ordered using vector clocks. Each client maintains a counter that increments with every operation. This allows the system to determine which operations "happened before" others.

3. **Automatic Merging**: When two users type at the same position simultaneously:
   - User A inserts character 'x' at position 5
   - User B inserts character 'y' at position 5
   - Yjs uses the client IDs as a tiebreaker (deterministic ordering)
   - Both clients converge to the same result (e.g., "xy" or "yx" — consistently)

4. **No Central Authority**: There is no server-side document. The server acts purely as a relay. Each client maintains its own copy of the Yjs document and applies updates locally.

### Update Flow

```
Client A types "hello"
    │
    ▼
Y.Doc generates binary update (Uint8Array)
    │
    ▼
WebSocket sends update to server
    │
    ▼
Server broadcasts to Client B, C, D...
    │
    ▼
Each client applies update to their local Y.Doc
    │
    ▼
y-monaco updates Monaco Editor UI automatically
```

---

## Concurrent Editing

### How Conflicts Are Resolved

Yjs handles concurrent edits without conflicts because CRDT operations are **commutative** and **idempotent**:

- **Commutative**: The order in which updates are applied doesn't matter — the result is the same.
- **Idempotent**: Applying the same update twice has no effect.

### Example Scenario

```
Time 0: Document = "function foo() {}"
        
Time 1: User A types at position 15:    "return 42;"
        User B types at position 15:    "const x = 1;"

Time 2: Both updates arrive at all clients
        Yjs merges them deterministically:
        "function foo() {const x = 1;return 42;}"
        
        All clients see the SAME result.
```

### What Yjs Does NOT Do

- It does not lock regions of the document
- It does not reject conflicting edits
- It does not require a central server to resolve conflicts
- It never loses any user's input

---

## WebSocket Communication Flow

### Connection Establishment

```
1. User opens room page
2. Frontend establishes two connections:
   a. Raw WebSocket → /ws/yjs/{roomCode}?token=<JWT>
   b. STOMP WebSocket → /ws/stomp (JWT in CONNECT headers)
3. Server validates JWT on both connections
4. For Yjs: Server sends stored document snapshot to new client
5. For STOMP: Client subscribes to presence and language topics
6. Client announces join via STOMP
```

### Document Sync Protocol

| Message Type | Direction | Description |
|-------------|-----------|-------------|
| 0 (Sync) | Bidirectional | Yjs document update (binary) |
| 1 (Awareness) | Bidirectional | Cursor/selection state |
| 2 (Snapshot Save) | Client → Server | Full document state for persistence |
| 3 (Snapshot Load) | Server → Client | Stored document state on connect |

### STOMP Topics

| Topic | Purpose |
|-------|---------|
| `/topic/room/{code}/presence` | Active users list updates |
| `/topic/room/{code}/language` | Language selection changes |

### Reconnection

The client implements exponential backoff reconnection:
- Starts at 1 second
- Doubles each attempt (2s, 4s, 8s, 16s...)
- Caps at 30 seconds
- Maximum 20 attempts
- On reconnect, the server sends the latest snapshot and Yjs merges it with local state

---

## Authentication Flow

```
1. User registers or logs in via REST API
2. Server validates credentials, returns JWT token
3. Frontend stores JWT in localStorage
4. All subsequent REST requests include: Authorization: Bearer <token>
5. WebSocket connections pass token:
   - Raw WS: Query parameter (?token=<JWT>)
   - STOMP: CONNECT frame header (Authorization: Bearer <token>)
6. Server validates JWT on every connection and request
7. Token expires after 24 hours
8. Page refresh: Token is restored from localStorage
```

---

## Persistence Strategy

### Document Snapshots

- Documents are stored as **binary snapshots** (`BYTEA` in PostgreSQL)
- Snapshots are the full Yjs document state encoded via `Y.encodeStateAsUpdate()`
- The client sends a snapshot to the server every **30 seconds**
- A final snapshot is sent when the client disconnects
- On room reopen, the stored snapshot is sent to the first connecting client

### Language Selection

- The selected programming language is persisted per room in the `document_snapshots` table
- Language changes are broadcast to all room members via STOMP
- The language is restored when the room is reopened

### Late Joiners

When a new user joins an active room:
1. The Yjs WebSocket handler sends the stored snapshot
2. The new client applies it to their empty Y.Doc
3. Subsequent updates from other clients are applied incrementally
4. The new user's editor converges to the current document state

---

## Scalability Considerations

### Current Architecture (Single Server)

The current implementation supports **20+ concurrent users per room** with:
- In-memory session management via `ConcurrentHashMap`
- Binary WebSocket relay (minimal CPU overhead)
- Periodic snapshot persistence (not per-keystroke)

### Scaling Strategies

1. **Horizontal Scaling with Redis**:
   - Replace in-memory presence tracking with Redis pub/sub
   - Use Redis for cross-instance message relay
   - Store sessions in Redis for sticky-session-free load balancing

2. **Message Queue**:
   - Use Kafka or RabbitMQ for reliable Yjs update distribution
   - Enables event sourcing for document history

3. **Dedicated Yjs Server**:
   - Run a Node.js `y-websocket` server alongside Spring Boot
   - Handles Yjs traffic while Spring Boot manages REST/auth/STOMP

4. **Database Optimization**:
   - Move snapshots to a blob store (S3) for large documents
   - Use connection pooling (HikariCP, already included in Spring Boot)
   - Consider read replicas for room/user queries

5. **CDN & Static Assets**:
   - Serve the React frontend via CDN
   - Use WebSocket load balancing with sticky sessions

---

## Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| React 18 | UI framework |
| TypeScript | Type safety |
| Vite | Build tool |
| Monaco Editor | Code editor (VS Code engine) |
| Yjs | CRDT collaboration engine |
| y-monaco | Yjs-Monaco binding |
| STOMP.js | STOMP WebSocket client |
| Axios | HTTP client |
| React Router | Client-side routing |
| Tailwind CSS v4 | Utility-first styling |

### Backend
| Technology | Purpose |
|-----------|---------|
| Spring Boot 3.3 | Application framework |
| Java 21 | Runtime |
| Spring Security | Authentication & authorization |
| Spring WebSocket | STOMP messaging |
| Spring Data JPA | Database ORM |
| PostgreSQL | Relational database |
| jjwt 0.12 | JWT token handling |
| BCrypt | Password hashing |
| Lombok | Boilerplate reduction |

---

## Project Structure

```
Real-time-code-collaboration/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ActiveUsersPanel.tsx
│   │   │   ├── CollaborativeEditor.tsx
│   │   │   ├── Navbar.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── RoomControls.tsx
│   │   ├── contexts/
│   │   │   ├── AuthContext.tsx
│   │   │   └── WebSocketContext.tsx
│   │   ├── hooks/
│   │   │   ├── useCollaboration.ts
│   │   │   └── usePresence.ts
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── EditorPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── authService.ts
│   │   │   ├── collaborationService.ts
│   │   │   └── roomService.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/
│   ├── src/main/java/com/collabcode/
│   │   ├── config/
│   │   │   ├── SecurityConfig.java
│   │   │   ├── StompWebSocketConfig.java
│   │   │   └── RawWebSocketConfig.java
│   │   ├── controller/
│   │   │   ├── AuthController.java
│   │   │   ├── RoomController.java
│   │   │   └── GlobalExceptionHandler.java
│   │   ├── dto/
│   │   │   ├── AuthResponse.java
│   │   │   ├── CreateRoomRequest.java
│   │   │   ├── JoinRoomRequest.java
│   │   │   ├── LoginRequest.java
│   │   │   ├── RegisterRequest.java
│   │   │   ├── RoomResponse.java
│   │   │   └── UserPresenceDTO.java
│   │   ├── model/
│   │   │   ├── DocumentSnapshot.java
│   │   │   ├── Room.java
│   │   │   ├── RoomParticipant.java
│   │   │   └── User.java
│   │   ├── repository/
│   │   │   ├── DocumentSnapshotRepository.java
│   │   │   ├── RoomParticipantRepository.java
│   │   │   ├── RoomRepository.java
│   │   │   └── UserRepository.java
│   │   ├── security/
│   │   │   ├── CustomUserDetailsService.java
│   │   │   ├── JwtAuthFilter.java
│   │   │   └── JwtUtil.java
│   │   ├── service/
│   │   │   ├── AuthService.java
│   │   │   ├── DocumentService.java
│   │   │   ├── PresenceService.java
│   │   │   └── RoomService.java
│   │   ├── websocket/
│   │   │   ├── StompAuthChannelInterceptor.java
│   │   │   ├── StompPresenceController.java
│   │   │   └── YjsWebSocketHandler.java
│   │   └── CollabCodeApplication.java
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   └── schema.sql
│   └── pom.xml
├── docs/
│   ├── api-documentation.md
│   ├── websocket-events.md
│   └── architecture-diagram.md
└── README.md
```

---

## Getting Started

### Prerequisites

- **Java 21** (JDK)
- **Node.js 18+** and npm
- **PostgreSQL 14+**
- **Maven 3.9+**

### 1. Database Setup

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE collabeditor;

# Exit psql
\q
```

The schema will be automatically created on first run via `schema.sql`.

### 2. Backend Setup

```bash
cd backend

# Build
mvn clean install -DskipTests

# Run
mvn spring-boot:run
```

The backend starts on `http://localhost:8080`.

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The frontend starts on `http://localhost:5173`.

### 4. Using the Application

1. Open `http://localhost:5173` in your browser
2. Register a new account
3. Create a room from the dashboard
4. Share the room code with collaborators
5. Collaborators join using the room code
6. Start coding together in real-time!

---

## API Reference

See [docs/api-documentation.md](docs/api-documentation.md) for complete REST API documentation.

See [docs/websocket-events.md](docs/websocket-events.md) for WebSocket event documentation.

See [docs/architecture-diagram.md](docs/architecture-diagram.md) for architecture diagrams.

---

## License

This project is built for educational and portfolio purposes.
