package com.collabcode.websocket.yjs;

import com.collabcode.model.DocumentSnapshot;
import com.collabcode.model.Room;
import com.collabcode.repository.RoomRepository;
import com.collabcode.service.DocumentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class YjsRoomManager {

    private static final Logger log = LoggerFactory.getLogger(YjsRoomManager.class);

    private final Map<String, YjsRoom> activeRooms = new ConcurrentHashMap<>();
    private final DocumentService documentService;
    private final RoomRepository roomRepository;
    private final ObjectMapper objectMapper;

    public YjsRoomManager(DocumentService documentService,
                          RoomRepository roomRepository,
                          ObjectMapper objectMapper) {
        this.documentService = documentService;
        this.roomRepository = roomRepository;
        this.objectMapper = objectMapper;
    }

    public YjsRoom getOrLoadRoom(String roomCode) {
        return activeRooms.computeIfAbsent(roomCode, code -> {
            Room room = roomRepository.findByRoomCodeWithOwner(code)
                    .orElseThrow(() -> new IllegalArgumentException("Room not found: " + code));
            Optional<DocumentSnapshot> snapshot = documentService.getSnapshot(code);
            byte[] data = snapshot.map(DocumentSnapshot::getDocumentData).orElse(new byte[0]);
            return new YjsRoom(code, room.getOwner().getUsername(), room.isReadOnly(), data);
        });
    }

    public YjsRoom getActiveRoom(String roomCode) {
        return activeRooms.get(roomCode);
    }

    public void setRoomReadOnly(String roomCode, boolean readOnly) {
        YjsRoom room = activeRooms.get(roomCode);
        if (room != null) {
            room.setReadOnly(readOnly);
        }
        broadcastControlEvent(roomCode, Map.of(
                "type", "READ_ONLY_CHANGED",
                "readOnly", readOnly
        ));
    }

    public void restoreSnapshotState(String roomCode, Long snapshotId, byte[] data, String restoredBy) {
        YjsRoom room = activeRooms.get(roomCode);
        if (room != null) {
            room.resetState(data);
        }
        broadcastControlEvent(roomCode, Map.of(
                "type", "SNAPSHOT_RESTORED",
                "snapshotId", snapshotId,
                "restoredBy", restoredBy
        ));
    }

    public void flushRoomIfDirty(String roomCode, String actorUsername, String label) {
        YjsRoom room = activeRooms.get(roomCode);
        if (room == null || !room.isDirty()) return;

        byte[] data = room.snapshotForPersistenceAndMarkClean();
        try {
            documentService.saveSnapshot(roomCode, data, null, actorUsername, label);
            log.debug("Persisted room '{}' ({} bytes, label={})", roomCode, data.length, label);
        } catch (Exception ex) {
            log.error("Failed to persist room '{}': {}", roomCode, ex.getMessage());
        }
    }

    public void evictIfEmpty(String roomCode) {
        YjsRoom room = activeRooms.get(roomCode);
        if (room != null && room.getSessionCount() == 0) {
            flushRoomIfDirty(roomCode, null, "last-leave");
            activeRooms.remove(roomCode, room);
        }
    }

    public void broadcastControlEvent(String roomCode, Map<String, Object> payload) {
        YjsRoom room = activeRooms.get(roomCode);
        if (room == null) return;

        try {
            String json = objectMapper.writeValueAsString(payload);
            byte[] frame = YjsProtocol.encodeControlEvent(json);
            BinaryMessage message = new BinaryMessage(frame);
            for (YjsRoom.SessionParticipant p : room.getParticipants()) {
                sendSafe(p.getSession(), message);
            }
        } catch (Exception ex) {
            log.error("Failed to broadcast control event to room '{}': {}", roomCode, ex.getMessage());
        }
    }

    public void closeRoomSessions(String roomCode, String reason) {
        YjsRoom room = activeRooms.remove(roomCode);
        if (room == null) return;

        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "type", "ROOM_DELETED",
                    "reason", reason
            ));
            BinaryMessage event = new BinaryMessage(YjsProtocol.encodeControlEvent(json));
            for (YjsRoom.SessionParticipant p : room.getParticipants()) {
                WebSocketSession s = p.getSession();
                sendSafe(s, event);
                try {
                    if (s.isOpen()) {
                        s.close(CloseStatus.NORMAL.withReason(reason));
                    }
                } catch (IOException ignored) {
                }
            }
        } catch (Exception ex) {
            log.warn("Error closing sessions for deleted room '{}': {}", roomCode, ex.getMessage());
        }
    }

    @Scheduled(fixedDelayString = "${app.yjs.flush-interval-ms:60000}")
    public void flushDirtyRooms() {
        for (String roomCode : activeRooms.keySet()) {
            flushRoomIfDirty(roomCode, null, "periodic");
        }
    }

    @PreDestroy
    public void flushAllOnShutdown() {
        log.info("Graceful shutdown: flushing {} active Yjs rooms", activeRooms.size());
        for (String roomCode : activeRooms.keySet()) {
            flushRoomIfDirty(roomCode, null, "shutdown");
        }
    }

    public static void sendSafe(WebSocketSession session, BinaryMessage message) {
        if (!session.isOpen()) return;
        try {
            session.sendMessage(message);
        } catch (Exception e) {
            log.debug("Failed to send binary message to session {}: {}", session.getId(), e.getMessage());
        }
    }
}
