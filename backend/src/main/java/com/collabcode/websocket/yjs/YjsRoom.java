package com.collabcode.websocket.yjs;

import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;

import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Deque;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory authoritative relay state for an active room.
 * Uses a per-instance epoch and monotonic sequence numbers so server restarts
 * or stale client acks cannot corrupt log compaction.
 */
public class YjsRoom {

    private static final SecureRandom EPOCH_RNG = new SecureRandom();
    private static final int SEND_TIME_LIMIT_MS = 5_000;
    private static final int SEND_BUFFER_LIMIT_BYTES = 2 * 1024 * 1024;
    private static final int MAX_WS_MESSAGES_PER_10S = 150;

    private final String roomCode;
    private final long epoch;
    private String ownerUsername;
    private volatile boolean readOnly;

    private byte[] baseState;
    private long baseSeq;
    private long nextSeq = 1L;
    private final List<LogEntry> updateLog = new ArrayList<>();
    private boolean dirty;

    private final Map<String, SessionParticipant> sessionParticipants = new ConcurrentHashMap<>();

    public YjsRoom(String roomCode, String ownerUsername, boolean readOnly, byte[] persistedBytes) {
        this.roomCode = roomCode;
        this.epoch = EPOCH_RNG.nextLong();
        this.ownerUsername = ownerUsername;
        this.readOnly = readOnly;

        YjsProtocol.PersistedState parsed = YjsProtocol.deserializeFromPersistence(persistedBytes);
        this.baseState = parsed.baseState();
        this.baseSeq = 0L;
        for (byte[] update : parsed.pendingUpdates()) {
            this.updateLog.add(new LogEntry(nextSeq++, update));
        }
        this.dirty = false;
    }

    public long getEpoch() {
        return epoch;
    }

    public String getRoomCode() {
        return roomCode;
    }

    public String getOwnerUsername() {
        return ownerUsername;
    }

    public void setOwnerUsername(String ownerUsername) {
        this.ownerUsername = ownerUsername;
    }

    public boolean isReadOnly() {
        return readOnly;
    }

    public void setReadOnly(boolean readOnly) {
        this.readOnly = readOnly;
    }

    public boolean canWrite(String username) {
        return !readOnly || (ownerUsername != null && ownerUsername.equals(username));
    }

    public WebSocketSession addSession(WebSocketSession rawSession, String username) {
        WebSocketSession decorated = (rawSession instanceof ConcurrentWebSocketSessionDecorator)
                ? rawSession
                : new ConcurrentWebSocketSessionDecorator(rawSession, SEND_TIME_LIMIT_MS, SEND_BUFFER_LIMIT_BYTES);
        sessionParticipants.put(rawSession.getId(), new SessionParticipant(decorated, username));
        return decorated;
    }

    public SessionParticipant removeSession(WebSocketSession rawSession) {
        return sessionParticipants.remove(rawSession.getId());
    }

    public void registerAwarenessClientId(String sessionId, long clientId) {
        SessionParticipant participant = sessionParticipants.get(sessionId);
        if (participant != null) {
            participant.setAwarenessClientId(clientId);
        }
    }

    public boolean allowInboundMessage(String sessionId) {
        SessionParticipant participant = sessionParticipants.get(sessionId);
        return participant == null || participant.allowMessage();
    }

    public void recordSentSeq(String sessionId, long seq) {
        SessionParticipant participant = sessionParticipants.get(sessionId);
        if (participant != null) {
            participant.recordSentSeq(seq);
        }
    }

    public Collection<SessionParticipant> getParticipants() {
        return sessionParticipants.values();
    }

    public int getSessionCount() {
        return sessionParticipants.size();
    }

    public synchronized byte[] buildInitPayloadForSession(String sessionId) {
        long maxSeq = updateLog.isEmpty() ? baseSeq : updateLog.get(updateLog.size() - 1).seq();
        if (sessionId != null) {
            recordSentSeq(sessionId, maxSeq);
        }
        return YjsProtocol.encodeInitState(epoch, baseSeq, baseState, updateLog);
    }

    public synchronized byte[] buildInitPayload() {
        return buildInitPayloadForSession(null);
    }

    public synchronized long appendUpdate(byte[] updateData) {
        long seq = nextSeq++;
        updateLog.add(new LogEntry(seq, updateData));
        dirty = true;
        return seq;
    }

    public synchronized boolean compact(String sessionId, long clientEpoch, long ackSeq, byte[] newBaseState) {
        if (clientEpoch != this.epoch) {
            return false;
        }
        if (!YjsProtocol.isPlausibleYjsUpdate(newBaseState)) {
            return false;
        }
        boolean hasExistingContent = (baseState != null && baseState.length > 2) || !updateLog.isEmpty();
        if (hasExistingContent && YjsProtocol.isEmptyYjsState(newBaseState)) {
            return false;
        }

        long maxAllowedSeq = nextSeq - 1;
        if (sessionId != null) {
            SessionParticipant participant = sessionParticipants.get(sessionId);
            if (participant != null) {
                maxAllowedSeq = Math.min(maxAllowedSeq, participant.getMaxSeqSent());
            }
        }
        if (ackSeq < baseSeq || ackSeq > maxAllowedSeq) {
            return false;
        }

        this.baseState = newBaseState;
        this.baseSeq = Math.max(this.baseSeq, ackSeq);

        Iterator<LogEntry> it = updateLog.iterator();
        while (it.hasNext()) {
            if (it.next().seq() <= ackSeq) {
                it.remove();
            } else {
                break;
            }
        }
        this.dirty = true;
        return true;
    }

    public synchronized boolean compact(long ackSeq, byte[] newBaseState) {
        return compact(null, this.epoch, ackSeq, newBaseState);
    }

    public synchronized void resetState(byte[] snapshotBytes) {
        YjsProtocol.PersistedState parsed = YjsProtocol.deserializeFromPersistence(snapshotBytes);
        this.baseState = parsed.baseState();
        this.updateLog.clear();
        this.baseSeq = nextSeq - 1;
        for (byte[] update : parsed.pendingUpdates()) {
            this.updateLog.add(new LogEntry(nextSeq++, update));
        }
        this.dirty = false;
    }

    public synchronized boolean isDirty() {
        return dirty;
    }

    public synchronized byte[] snapshotForPersistenceAndMarkClean() {
        byte[] serialized = YjsProtocol.serializeForPersistence(baseState, updateLog);
        dirty = false;
        return serialized;
    }

    public synchronized byte[] snapshotForPersistence() {
        return YjsProtocol.serializeForPersistence(baseState, updateLog);
    }

    public synchronized int getLogSize() {
        return updateLog.size();
    }

    public synchronized long getBaseSeq() {
        return baseSeq;
    }

    public record LogEntry(long seq, byte[] data) {
    }

    public static final class SessionParticipant {
        private final WebSocketSession session;
        private final String username;
        private volatile Long awarenessClientId;
        private volatile long maxSeqSent;
        private final Deque<Long> inboundTimestamps = new ArrayDeque<>();

        SessionParticipant(WebSocketSession session, String username) {
            this.session = session;
            this.username = username;
        }

        public WebSocketSession getSession() {
            return session;
        }

        public String getUsername() {
            return username;
        }

        public Long getAwarenessClientId() {
            return awarenessClientId;
        }

        void setAwarenessClientId(Long awarenessClientId) {
            this.awarenessClientId = awarenessClientId;
        }

        long getMaxSeqSent() {
            return maxSeqSent;
        }

        void recordSentSeq(long seq) {
            if (seq > this.maxSeqSent) {
                this.maxSeqSent = seq;
            }
        }

        synchronized boolean allowMessage() {
            long now = System.currentTimeMillis();
            while (!inboundTimestamps.isEmpty() && now - inboundTimestamps.peekFirst() >= 10_000L) {
                inboundTimestamps.pollFirst();
            }
            if (inboundTimestamps.size() >= MAX_WS_MESSAGES_PER_10S) {
                return false;
            }
            inboundTimestamps.addLast(now);
            return true;
        }
    }
}
