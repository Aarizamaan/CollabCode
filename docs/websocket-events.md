# WebSocket Wire Protocol (`/ws/yjs/{roomCode}`)

CollabCode uses a **single binary WebSocket** for Yjs CRDT synchronization, remote cursor/presence awareness, ack-based log compaction, and room control events.

## Handshake & Authentication

1. Client calls `POST /api/rooms/{roomCode}/ws-ticket` (with `Authorization: Bearer <JWT>`).
2. Server verifies room membership and issues a 30-second single-use `ticket`.
3. Client connects to:
   `wss://<host>/ws/yjs/{roomCode}?ticket=<ticket>`
4. `YjsHandshakeInterceptor` validates and consumes the ticket and checks membership before HTTP upgrade (`401`/`403` on failure).

## Binary Frame Format

Byte `0` identifies the message type:

| Byte 0 | Name | Direction | Format |
|---|---|---|---|
| `0x00` | `SYNC_UPDATE` | Client → Server | `[0x00][Yjs update bytes]` |
| `0x00` | `SYNC_UPDATE` | Server → Other Clients | `[0x00][8-byte seq][Yjs update bytes]` |
| `0x01` | `AWARENESS` | Bidirectional | `[0x01][y-protocols/awareness bytes]` |
| `0x02` | `COMPACT_STATE` | Client → Server | `[0x02][8-byte epoch][8-byte ackSeq][full Y.encodeStateAsUpdate bytes]` |
| `0x03` | `INIT_STATE` | Server → Client | `[0x03][8-byte epoch][8-byte baseSeq][4-byte baseLen][baseBytes][4-byte logCount]([8-byte seq][4-byte len][updateBytes])*` |
| `0x04` | `CONTROL_EVENT` | Server → Client | `[0x04][UTF-8 JSON]` (`PEER_LEFT`, `READ_ONLY_CHANGED`, `ROOM_LOCKED`, `SNAPSHOT_RESTORED`, `ROOM_DELETED`, `ERROR`) |
| `0x05` | `REGISTER_CLIENT` | Client → Server | `[0x05][8-byte awarenessClientId]` |

## Convergence Guarantees
- **Late Joiners**: Receive `INIT_STATE` containing the compacted base state plus every subsequent logged update.
- **Compaction**: Clients periodically send `COMPACT_STATE` with `ackSeq`. The server trims only entries with `seq <= ackSeq`, preserving any concurrent updates from peers.
- **Offline Edits**: On reconnect, clients apply `INIT_STATE` and push their full state as `SYNC_UPDATE` so peers merge offline edits cleanly.
- **Persistence**: Dirty rooms are flushed to `document_snapshots` every 60s, on last-client disconnect, and on graceful shutdown using a lossless `CCY1` envelope when uncompacted log entries remain.
