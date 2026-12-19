package com.collabcode.websocket.yjs;

import org.junit.jupiter.api.Test;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketExtension;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.WebSocketMessage;
import org.springframework.web.socket.WebSocketSession;

import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.ByteBuffer;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;

class YjsRoomTest {

    // Valid minimal Yjs binary shapes (1 client, minimal structural header)
    private static byte[] validYjsBytes(int tag) {
        return new byte[]{0x01, 0x01, 0x00, (byte) tag};
    }

    @Test
    void appendCompactAndPersistenceRoundTrip() {
        YjsRoom room = new YjsRoom("ROOM1234", "alice", false, new byte[0]);
        assertTrue(room.canWrite("alice"));
        assertTrue(room.canWrite("bob"));

        long seq1 = room.appendUpdate(validYjsBytes(1));
        long seq2 = room.appendUpdate(validYjsBytes(2));
        long seq3 = room.appendUpdate(validYjsBytes(3));
        assertEquals(1L, seq1);
        assertEquals(2L, seq2);
        assertEquals(3L, seq3);
        assertEquals(3, room.getLogSize());
        assertTrue(room.isDirty());

        byte[] compacted = validYjsBytes(99);
        assertTrue(room.compact(seq2, compacted));
        assertEquals(1, room.getLogSize());

        byte[] persisted = room.snapshotForPersistenceAndMarkClean();
        assertFalse(room.isDirty());

        YjsRoom reloaded = new YjsRoom("ROOM1234", "alice", false, persisted);
        assertEquals(1, reloaded.getLogSize());

        byte[] initPayload = reloaded.buildInitPayload();
        assertEquals(YjsProtocol.MSG_INIT_STATE, initPayload[0]);
        ByteBuffer buf = ByteBuffer.wrap(initPayload, 1, initPayload.length - 1);
        long epoch = buf.getLong();
        assertEquals(reloaded.getEpoch(), epoch);
        buf.getLong(); // baseSeq
        int baseLen = buf.getInt();
        byte[] baseOut = new byte[baseLen];
        buf.get(baseOut);
        assertArrayEquals(compacted, baseOut);
        assertEquals(1, buf.getInt()); // 1 pending update
    }

    @Test
    void rejectsStaleEpochAndOutOfBoundsAckAfterRestart() {
        YjsRoom room = new YjsRoom("RESTART1", "alice", false, new byte[0]);
        long seq1 = room.appendUpdate(validYjsBytes(1));
        long seq2 = room.appendUpdate(validYjsBytes(2));
        assertEquals(2, room.getLogSize());

        // Stale epoch from a prior JVM generation with ackSeq=500 must be rejected
        long staleEpoch = room.getEpoch() ^ 0x12345678L;
        assertFalse(room.compact("s1", staleEpoch, 500L, validYjsBytes(9)));
        assertEquals(2, room.getLogSize());
        assertEquals(0L, room.getBaseSeq());

        // Even with current epoch, ackSeq > sessionMaxSeqSent must be rejected
        WebSocketSession s1 = dummySession("s1");
        room.addSession(s1, "alice");
        room.recordSentSeq("s1", seq1);
        assertFalse(room.compact("s1", room.getEpoch(), seq2, validYjsBytes(9)));
        assertEquals(2, room.getLogSize());

        // Valid epoch and ackSeq <= sessionMaxSeqSent succeeds
        assertTrue(room.compact("s1", room.getEpoch(), seq1, validYjsBytes(9)));
        assertEquals(1, room.getLogSize());
    }

    @Test
    void rejectsEmptyOrNonYjsCompactionPayloads() {
        YjsRoom room = new YjsRoom("POISON01", "alice", false, new byte[0]);
        long seq1 = room.appendUpdate(validYjsBytes(1));

        // Empty doc [0x00, 0x00] cannot wipe a non-empty room
        assertFalse(room.compact(seq1, new byte[]{0x00, 0x00}));
        // Arbitrary ASCII string cannot pass lib0 client-count header check
        assertFalse(room.compact(seq1, "not-yjs-bytes".getBytes()));
        // Empty byte[] cannot compact
        assertFalse(room.compact(seq1, new byte[0]));
        assertEquals(1, room.getLogSize());
    }

    @Test
    void readOnlyModeRestrictsNonHosts() {
        YjsRoom room = new YjsRoom("ROOM1234", "alice", true, new byte[0]);
        assertTrue(room.canWrite("alice"));
        assertFalse(room.canWrite("bob"));

        room.setReadOnly(false);
        assertTrue(room.canWrite("bob"));
    }

    @Test
    void randomizedAppendAndCompactStressTest() {
        YjsRoom room = new YjsRoom("STRESS01", "alice", false, new byte[0]);
        Random rng = new Random(42);
        long maxApplied = 0;

        for (int i = 0; i < 500; i++) {
            long seq = room.appendUpdate(validYjsBytes(i));
            if (i % 17 == 0) {
                long ack = maxApplied + rng.nextInt((int) Math.max(1, seq - maxApplied));
                assertTrue(room.compact(ack, validYjsBytes((int) ack)));
                maxApplied = Math.max(maxApplied, ack);
            }
        }
        assertTrue(room.getLogSize() >= 0);
        byte[] persisted = room.snapshotForPersistence();
        YjsRoom reloaded = new YjsRoom("STRESS01", "alice", false, persisted);
        assertEquals(room.getLogSize(), reloaded.getLogSize());
    }

    private static WebSocketSession dummySession(String id) {
        return new WebSocketSession() {
            private final Map<String, Object> attrs = new ConcurrentHashMap<>();
            @Override public String getId() { return id; }
            @Override public URI getUri() { return null; }
            @Override public org.springframework.http.HttpHeaders getHandshakeHeaders() { return new org.springframework.http.HttpHeaders(); }
            @Override public Map<String, Object> getAttributes() { return attrs; }
            @Override public Principal getPrincipal() { return null; }
            @Override public InetSocketAddress getLocalAddress() { return null; }
            @Override public InetSocketAddress getRemoteAddress() { return null; }
            @Override public String getAcceptedProtocol() { return null; }
            @Override public void setTextMessageSizeLimit(int messageSizeLimit) {}
            @Override public int getTextMessageSizeLimit() { return 0; }
            @Override public void setBinaryMessageSizeLimit(int messageSizeLimit) {}
            @Override public int getBinaryMessageSizeLimit() { return 0; }
            @Override public List<WebSocketExtension> getExtensions() { return List.of(); }
            @Override public void sendMessage(WebSocketMessage<?> message) {}
            @Override public boolean isOpen() { return true; }
            @Override public void close() {}
            @Override public void close(CloseStatus status) {}
        };
    }
}
