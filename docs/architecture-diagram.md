# Architecture Diagram

```mermaid
flowchart TB
    Client["Browser SPA (React 19 · Monaco · Yjs · Awareness)"]
    Proxy["Caddy (TLS) + Nginx (SPA & Reverse Proxy)"]
    WS["Raw Binary WS (/ws/yjs/{roomCode})"]
    Interceptor["YjsHandshakeInterceptor (Ticket + Room Membership)"]
    RoomMgr["YjsRoomManager -> YjsRoom (Base + Update Log + Ack Compaction)"]
    REST["Spring Boot REST + Security + Bucket4j"]
    DB[("PostgreSQL + Flyway")]
    Wandbox["Wandbox Sandbox"]
    Gemini["Google Gemini API"]

    Client -->|"HTTPS / WSS"| Proxy
    Proxy -->|"/ws/yjs/*"| Interceptor --> WS --> RoomMgr
    Proxy -->|"/api/*"| REST
    RoomMgr -->|"Dirty Flush & Snapshots"| DB
    REST --> DB
    REST --> Wandbox
    REST --> Gemini
```
