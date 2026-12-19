package com.collabcode.websocket.yjs;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Binary wire protocol for the single Yjs WebSocket (/ws/yjs/{roomCode}).
 *
 * Frame types (byte 0):
 * - 0x00 SYNC_UPDATE:     Client->Server: [0x00][updateBytes]
 *                         Server->Client: [0x00][8-byte seq][updateBytes]
 * - 0x01 AWARENESS:       Bidirectional:  [0x01][awarenessBytes]
 * - 0x02 COMPACT_STATE:   Client->Server: [0x02][8-byte epoch][8-byte ackSeq][fullYjsStateBytes]
 * - 0x03 INIT_STATE:      Server->Client: [0x03][8-byte epoch][8-byte baseSeq][4-byte baseLen][baseBytes][4-byte logCount]([8-byte seq][4-byte len][updateBytes])*
 * - 0x04 CONTROL_EVENT:   Server->Client: [0x04][UTF-8 JSON payload]
 * - 0x05 REGISTER_CLIENT: Client->Server: [0x05][8-byte awarenessClientId]
 */
public final class YjsProtocol {

    public static final byte MSG_SYNC_UPDATE = 0x00;
    public static final byte MSG_AWARENESS = 0x01;
    public static final byte MSG_COMPACT_STATE = 0x02;
    public static final byte MSG_INIT_STATE = 0x03;
    public static final byte MSG_CONTROL_EVENT = 0x04;
    public static final byte MSG_REGISTER_CLIENT = 0x05;

    private static final byte[] PERSIST_MAGIC = new byte[]{'C', 'C', 'Y', '1'};

    private YjsProtocol() {
    }

    public static byte[] encodeSyncUpdate(long seq, byte[] update) {
        ByteBuffer buffer = ByteBuffer.allocate(1 + Long.BYTES + update.length);
        buffer.put(MSG_SYNC_UPDATE);
        buffer.putLong(seq);
        buffer.put(update);
        return buffer.array();
    }

    public static byte[] encodeInitState(long epoch, long baseSeq, byte[] baseState, List<YjsRoom.LogEntry> entries) {
        byte[] safeBase = baseState != null ? baseState : new byte[0];
        int totalSize = 1 + Long.BYTES + Long.BYTES + Integer.BYTES + safeBase.length + Integer.BYTES;
        for (YjsRoom.LogEntry entry : entries) {
            totalSize += Long.BYTES + Integer.BYTES + entry.data().length;
        }

        ByteBuffer buffer = ByteBuffer.allocate(totalSize);
        buffer.put(MSG_INIT_STATE);
        buffer.putLong(epoch);
        buffer.putLong(baseSeq);
        buffer.putInt(safeBase.length);
        buffer.put(safeBase);
        buffer.putInt(entries.size());
        for (YjsRoom.LogEntry entry : entries) {
            buffer.putLong(entry.seq());
            buffer.putInt(entry.data().length);
            buffer.put(entry.data());
        }
        return buffer.array();
    }

    public static byte[] encodeControlEvent(String json) {
        byte[] jsonBytes = json.getBytes(StandardCharsets.UTF_8);
        ByteBuffer buffer = ByteBuffer.allocate(1 + jsonBytes.length);
        buffer.put(MSG_CONTROL_EVENT);
        buffer.put(jsonBytes);
        return buffer.array();
    }

    public static CompactPayload decodeCompactState(byte[] frame) {
        if (frame.length < 1 + Long.BYTES + Long.BYTES) {
            throw new IllegalArgumentException("Invalid compact state frame");
        }
        ByteBuffer buffer = ByteBuffer.wrap(frame, 1, frame.length - 1);
        long epoch = buffer.getLong();
        long ackSeq = buffer.getLong();
        byte[] state = new byte[buffer.remaining()];
        buffer.get(state);
        return new CompactPayload(epoch, ackSeq, state);
    }

    public static long decodeClientId(byte[] frame) {
        if (frame.length < 1 + Long.BYTES) {
            throw new IllegalArgumentException("Invalid register client frame");
        }
        ByteBuffer buffer = ByteBuffer.wrap(frame, 1, Long.BYTES);
        return buffer.getLong();
    }

    /**
     * Lightweight structural sanity check for a lib0-encoded Yjs v1 update/state.
     * Rejects empty/arbitrary text payloads that cannot possibly be valid Yjs updates.
     */
    public static boolean isPlausibleYjsUpdate(byte[] data) {
        if (data == null || data.length < 2) {
            return false;
        }
        int idx = 0;
        long numClients = 0;
        int shift = 0;
        while (idx < data.length) {
            int b = data[idx++] & 0xFF;
            numClients |= (long) (b & 0x7F) << shift;
            if ((b & 0x80) == 0) break;
            shift += 7;
            if (shift > 35) return false;
        }
        if (numClients < 0 || numClients > data.length) {
            return false;
        }
        return true;
    }

    public static boolean isEmptyYjsState(byte[] data) {
        return data != null && data.length == 2 && data[0] == 0x00 && data[1] == 0x00;
    }

    public static byte[] serializeForPersistence(byte[] baseState, List<YjsRoom.LogEntry> entries) {
        byte[] safeBase = baseState != null ? baseState : new byte[0];
        if (entries.isEmpty()) {
            return safeBase;
        }
        int totalSize = PERSIST_MAGIC.length + Integer.BYTES + safeBase.length + Integer.BYTES;
        for (YjsRoom.LogEntry entry : entries) {
            totalSize += Integer.BYTES + entry.data().length;
        }
        ByteBuffer buffer = ByteBuffer.allocate(totalSize);
        buffer.put(PERSIST_MAGIC);
        buffer.putInt(safeBase.length);
        buffer.put(safeBase);
        buffer.putInt(entries.size());
        for (YjsRoom.LogEntry entry : entries) {
            buffer.putInt(entry.data().length);
            buffer.put(entry.data());
        }
        return buffer.array();
    }

    public static PersistedState deserializeFromPersistence(byte[] raw) {
        if (raw == null || raw.length == 0) {
            return new PersistedState(new byte[0], List.of());
        }
        if (raw.length >= PERSIST_MAGIC.length
                && raw[0] == PERSIST_MAGIC[0]
                && raw[1] == PERSIST_MAGIC[1]
                && raw[2] == PERSIST_MAGIC[2]
                && raw[3] == PERSIST_MAGIC[3]) {
            ByteBuffer buffer = ByteBuffer.wrap(raw, PERSIST_MAGIC.length, raw.length - PERSIST_MAGIC.length);
            int baseLen = buffer.getInt();
            byte[] base = new byte[baseLen];
            buffer.get(base);
            int count = buffer.getInt();
            java.util.ArrayList<byte[]> updates = new java.util.ArrayList<>(count);
            for (int i = 0; i < count; i++) {
                int len = buffer.getInt();
                byte[] update = new byte[len];
                buffer.get(update);
                updates.add(update);
            }
            return new PersistedState(base, updates);
        }
        return new PersistedState(raw, List.of());
    }

    public record CompactPayload(long epoch, long ackSeq, byte[] state) {
    }

    public record PersistedState(byte[] baseState, List<byte[]> pendingUpdates) {
    }
}
