package com.collabcode.websocket;

import com.collabcode.websocket.yjs.YjsProtocol;
import com.collabcode.websocket.yjs.YjsRoom;
import com.collabcode.websocket.yjs.YjsRoomManager;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;

import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.Map;

/**
 * Single binary WebSocket handler for Yjs CRDT sync, awareness (cursors & presence),
 * epoch-verified ack compaction, and room control notifications.
 */
@Component
public class YjsWebSocketHandler extends BinaryWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(YjsWebSocketHandler.class);

    private final YjsRoomManager roomManager;
    private final ObjectMapper objectMapper;
    private final int maxBinaryMessageBytes;

    public YjsWebSocketHandler(YjsRoomManager roomManager,
                               ObjectMapper objectMapper,
                               @Value("${app.yjs.max-binary-message-bytes:2097152}") int maxBinaryMessageBytes) {
        this.roomManager = roomManager;
        this.objectMapper = objectMapper;
        this.maxBinaryMessageBytes = maxBinaryMessageBytes;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String roomCode = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_ROOM_CODE);
        String username = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_USERNAME);

        if (roomCode == null || username == null) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        YjsRoom room = roomManager.getOrLoadRoom(roomCode);
        WebSocketSession decorated = room.addSession(session, username);

        log.info("User '{}' connected to Yjs room '{}' (session={})", username, roomCode, session.getId());

        byte[] initPayload = room.buildInitPayloadForSession(session.getId());
        YjsRoomManager.sendSafe(decorated, new BinaryMessage(initPayload));

        if (room.isReadOnly()) {
            String json = objectMapper.writeValueAsString(Map.of(
                    "type", "READ_ONLY_CHANGED",
                    "readOnly", true
            ));
            YjsRoomManager.sendSafe(decorated, new BinaryMessage(YjsProtocol.encodeControlEvent(json)));
        }

        // Prompt existing peers to broadcast their current awareness (presence + cursor) immediately
        String requestAwarenessJson = objectMapper.writeValueAsString(Map.of("type", "REQUEST_AWARENESS"));
        broadcastToOthers(decorated, room, YjsProtocol.encodeControlEvent(requestAwarenessJson), null);
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) throws Exception {
        String roomCode = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_ROOM_CODE);
        String username = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_USERNAME);
        if (roomCode == null || username == null) return;

        YjsRoom room = roomManager.getActiveRoom(roomCode);
        if (room == null) return;

        if (!room.allowInboundMessage(session.getId())) {
            log.warn("WebSocket message rate limit exceeded for user '{}' in room '{}'", username, roomCode);
            sendControlError(session, "Message rate limit exceeded. Slow down briefly.");
            return;
        }

        ByteBuffer payload = message.getPayload();
        if (payload.remaining() == 0) return;
        if (payload.remaining() > maxBinaryMessageBytes) {
            log.warn("Rejected oversized WS payload ({} bytes) from user '{}' in room '{}'",
                    payload.remaining(), username, roomCode);
            session.close(CloseStatus.TOO_BIG_TO_PROCESS);
            return;
        }

        byte[] frame = new byte[payload.remaining()];
        payload.get(frame);
        byte messageType = frame[0];

        switch (messageType) {
            case YjsProtocol.MSG_SYNC_UPDATE -> handleSyncUpdate(session, room, username, frame);
            case YjsProtocol.MSG_AWARENESS -> broadcastToOthers(session, room, frame, null);
            case YjsProtocol.MSG_COMPACT_STATE -> handleCompactState(session, room, username, frame);
            case YjsProtocol.MSG_REGISTER_CLIENT -> handleRegisterClient(session, room, frame);
            default -> log.warn("Unknown Yjs frame type {} from user '{}' in room '{}'",
                    messageType & 0xFF, username, roomCode);
        }
    }

    private void handleSyncUpdate(WebSocketSession session, YjsRoom room, String username, byte[] frame) {
        if (frame.length <= 1) return;

        if (!room.canWrite(username)) {
            log.debug("Dropped write update from non-host '{}' in read-only room '{}'", username, room.getRoomCode());
            sendControlError(session, "Room is in host-only editing mode.");
            return;
        }

        byte[] updateBytes = Arrays.copyOfRange(frame, 1, frame.length);
        if (!YjsProtocol.isPlausibleYjsUpdate(updateBytes)) {
            log.warn("Dropped malformed Yjs update from '{}' in room '{}'", username, room.getRoomCode());
            return;
        }

        long seq = room.appendUpdate(updateBytes);
        byte[] outbound = YjsProtocol.encodeSyncUpdate(seq, updateBytes);
        broadcastToOthers(session, room, outbound, seq);
    }

    private void handleCompactState(WebSocketSession session, YjsRoom room, String username, byte[] frame) {
        if (!room.canWrite(username)) {
            return;
        }
        try {
            YjsProtocol.CompactPayload compact = YjsProtocol.decodeCompactState(frame);
            boolean accepted = room.compact(session.getId(), compact.epoch(), compact.ackSeq(), compact.state());
            if (!accepted) {
                log.debug("Ignored stale or invalid compact frame (epoch={}, ack={}) from '{}' in room '{}'",
                        compact.epoch(), compact.ackSeq(), username, room.getRoomCode());
            }
        } catch (IllegalArgumentException ex) {
            log.warn("Malformed compact frame from '{}' in room '{}': {}", username, room.getRoomCode(), ex.getMessage());
        }
    }

    private void handleRegisterClient(WebSocketSession session, YjsRoom room, byte[] frame) {
        try {
            long clientId = YjsProtocol.decodeClientId(frame);
            room.registerAwarenessClientId(session.getId(), clientId);
        } catch (IllegalArgumentException ex) {
            log.warn("Malformed register-client frame in room '{}'", room.getRoomCode());
        }
    }

    private void broadcastToOthers(WebSocketSession sender, YjsRoom room, byte[] frame, Long seqIfSync) {
        BinaryMessage outbound = new BinaryMessage(frame);
        for (YjsRoom.SessionParticipant p : room.getParticipants()) {
            WebSocketSession s = p.getSession();
            if (!s.getId().equals(sender.getId())) {
                if (seqIfSync != null) {
                    room.recordSentSeq(s.getId(), seqIfSync);
                }
                YjsRoomManager.sendSafe(s, outbound);
            }
        }
    }

    private void sendControlError(WebSocketSession session, String errorMessage) {
        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "type", "ERROR",
                    "message", errorMessage
            ));
            YjsRoomManager.sendSafe(session, new BinaryMessage(YjsProtocol.encodeControlEvent(json)));
        } catch (Exception ignored) {
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String roomCode = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_ROOM_CODE);
        String username = (String) session.getAttributes().get(YjsHandshakeInterceptor.ATTR_USERNAME);
        if (roomCode == null) return;

        YjsRoom room = roomManager.getActiveRoom(roomCode);
        if (room == null) return;

        YjsRoom.SessionParticipant participant = room.removeSession(session);
        if (participant != null && participant.getAwarenessClientId() != null) {
            roomManager.broadcastControlEvent(roomCode, Map.of(
                    "type", "PEER_LEFT",
                    "clientId", participant.getAwarenessClientId()
            ));
        }

        log.info("User '{}' disconnected from Yjs room '{}' (status={})", username, roomCode, status);
        roomManager.evictIfEmpty(roomCode);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        log.error("WebSocket transport error for session {}: {}", session.getId(), exception.getMessage());
        afterConnectionClosed(session, CloseStatus.SERVER_ERROR);
    }
}
