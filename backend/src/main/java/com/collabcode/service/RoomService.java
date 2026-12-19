package com.collabcode.service;

import com.collabcode.dto.CreateRoomRequest;
import com.collabcode.dto.RoomResponse;
import com.collabcode.dto.SnapshotSummaryDTO;
import com.collabcode.exception.ForbiddenException;
import com.collabcode.exception.ResourceNotFoundException;
import com.collabcode.model.DocumentSnapshot;
import com.collabcode.model.Room;
import com.collabcode.model.RoomParticipant;
import com.collabcode.model.User;
import com.collabcode.repository.DocumentSnapshotRepository;
import com.collabcode.repository.RoomParticipantRepository;
import com.collabcode.repository.RoomRepository;
import com.collabcode.repository.UserRepository;
import com.collabcode.websocket.yjs.YjsRoomManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RoomService {

    private static final Logger log = LoggerFactory.getLogger(RoomService.class);
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 8;

    private final RoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final DocumentSnapshotRepository snapshotRepository;
    private final DocumentService documentService;
    private final YjsRoomManager yjsRoomManager;
    private final SecureRandom random = new SecureRandom();
    private final long roomExpiryHours;

    public RoomService(RoomRepository roomRepository,
                       RoomParticipantRepository participantRepository,
                       UserRepository userRepository,
                       DocumentSnapshotRepository snapshotRepository,
                       DocumentService documentService,
                       YjsRoomManager yjsRoomManager,
                       @Value("${app.rooms.expiry-hours:48}") long roomExpiryHours) {
        this.roomRepository = roomRepository;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
        this.snapshotRepository = snapshotRepository;
        this.documentService = documentService;
        this.yjsRoomManager = yjsRoomManager;
        this.roomExpiryHours = roomExpiryHours;
    }

    @Transactional
    public RoomResponse createRoom(CreateRoomRequest request, String username) {
        User owner = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String roomCode = generateUniqueCode();
        Room room = Room.builder()
                .roomCode(roomCode)
                .name(request.getName().trim())
                .owner(owner)
                .locked(false)
                .readOnly(false)
                .lastActiveAt(Instant.now())
                .build();

        room = roomRepository.save(room);

        RoomParticipant participant = RoomParticipant.builder()
                .room(room)
                .user(owner)
                .build();
        participantRepository.save(participant);

        return toRoomResponse(room, List.of(owner.getUsername()), "javascript");
    }

    @Transactional
    public RoomResponse joinRoom(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCodeWithOwner(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        boolean alreadyMember = participantRepository.existsByRoomIdAndUserId(room.getId(), user.getId());
        if (!alreadyMember) {
            if (room.isLocked()) {
                throw new ForbiddenException("Room is locked by the host");
            }
            RoomParticipant participant = RoomParticipant.builder()
                    .room(room)
                    .user(user)
                    .build();
            participantRepository.save(participant);
        }

        room.setLastActiveAt(Instant.now());
        roomRepository.save(room);

        return toRoomResponse(room);
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoomByCode(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        Room room = roomRepository.findByRoomCodeWithOwner(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!participantRepository.existsByRoomIdAndUserId(room.getId(), user.getId())) {
            throw new ForbiddenException("You are not a member of this room");
        }

        return toRoomResponse(room);
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> getUserRooms(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<RoomParticipant> participations = participantRepository.findByUserIdWithRoomAndOwner(user.getId());
        if (participations.isEmpty()) {
            return List.of();
        }

        List<Long> roomIds = participations.stream()
                .map(p -> p.getRoom().getId())
                .toList();

        Map<Long, List<String>> participantsByRoom = new HashMap<>();
        for (Object[] row : participantRepository.findUsernamesByRoomIds(roomIds)) {
            Long rId = ((Number) row[0]).longValue();
            String uname = (String) row[1];
            participantsByRoom.computeIfAbsent(rId, k -> new ArrayList<>()).add(uname);
        }

        Map<Long, String> languageByRoom = new HashMap<>();
        for (Object[] row : snapshotRepository.findLatestLanguagesByRoomIds(roomIds)) {
            Long rId = ((Number) row[0]).longValue();
            String lang = (String) row[1];
            if (documentService.isSupportedLanguage(lang)) {
                languageByRoom.put(rId, lang);
            }
        }

        return participations.stream()
                .map(p -> {
                    Room r = p.getRoom();
                    return toRoomResponse(
                            r,
                            participantsByRoom.getOrDefault(r.getId(), List.of()),
                            languageByRoom.getOrDefault(r.getId(), "javascript")
                    );
                })
                .toList();
    }

    @Transactional
    public RoomResponse setLocked(String roomCode, boolean locked, String username) {
        Room room = requireHost(roomCode, username);
        room.setLocked(locked);
        room.setLastActiveAt(Instant.now());
        roomRepository.save(room);

        yjsRoomManager.broadcastControlEvent(room.getRoomCode(), Map.of(
                "type", "ROOM_LOCKED",
                "locked", locked
        ));
        return toRoomResponse(room);
    }

    @Transactional
    public RoomResponse setReadOnly(String roomCode, boolean readOnly, String username) {
        Room room = requireHost(roomCode, username);
        room.setReadOnly(readOnly);
        room.setLastActiveAt(Instant.now());
        roomRepository.save(room);

        yjsRoomManager.setRoomReadOnly(room.getRoomCode(), readOnly);
        return toRoomResponse(room);
    }

    @Transactional
    public void updateLanguage(String roomCode, String language, String username) {
        String normalizedCode = normalizeCode(roomCode);
        Room room = roomRepository.findByRoomCodeWithOwner(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        if (!isUserInRoom(normalizedCode, username)) {
            throw new ForbiddenException("You are not a member of this room");
        }
        if (room.isReadOnly() && !room.getOwner().getUsername().equals(username)) {
            throw new ForbiddenException("Room is in host-only editing mode");
        }
        documentService.updateLanguage(normalizedCode, language, username);
        room.setLastActiveAt(Instant.now());
        roomRepository.save(room);
    }

    @Transactional
    public void deleteRoom(String roomCode, String username) {
        Room room = requireHost(roomCode, username);
        String normalizedCode = room.getRoomCode();
        yjsRoomManager.closeRoomSessions(normalizedCode, "Room deleted by host");
        roomRepository.delete(room);
    }

    @Transactional
    public void leaveRoom(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        Room room = roomRepository.findByRoomCodeWithOwner(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        if (room.getOwner().getUsername().equals(username)) {
            throw new IllegalArgumentException("Room host cannot leave; delete the room instead");
        }
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        participantRepository.deleteByRoomIdAndUserId(room.getId(), user.getId());
    }

    @Transactional(readOnly = true)
    public List<SnapshotSummaryDTO> getSnapshots(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        if (!isUserInRoom(normalizedCode, username)) {
            throw new ForbiddenException("You are not a member of this room");
        }
        return documentService.listSnapshots(normalizedCode);
    }

    @Transactional
    public void restoreSnapshot(String roomCode, Long snapshotId, String username) {
        Room room = requireHost(roomCode, username);
        String normalizedCode = room.getRoomCode();
        DocumentSnapshot snapshot = documentService.getSnapshotById(normalizedCode, snapshotId);
        byte[] data = snapshot.getDocumentData() != null ? snapshot.getDocumentData() : new byte[0];

        documentService.saveSnapshot(normalizedCode, data, snapshot.getLanguage(), username, "restore");
        room.setLastActiveAt(Instant.now());
        roomRepository.save(room);

        yjsRoomManager.restoreSnapshotState(normalizedCode, snapshotId, data, username);
    }

    @Transactional(readOnly = true)
    public boolean isUserInRoom(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        Room room = roomRepository.findByRoomCode(normalizedCode).orElse(null);
        if (room == null) return false;

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return false;

        return participantRepository.existsByRoomIdAndUserId(room.getId(), user.getId());
    }

    @Scheduled(fixedDelay = 3_600_000)
    @Transactional
    public void cleanupExpiredRooms() {
        if (roomExpiryHours <= 0) return;
        Instant cutoff = Instant.now().minus(roomExpiryHours, ChronoUnit.HOURS);
        List<Room> allRooms = roomRepository.findAll();
        for (Room room : allRooms) {
            if (room.getLastActiveAt() != null && room.getLastActiveAt().isBefore(cutoff)) {
                yjsRoomManager.closeRoomSessions(room.getRoomCode(), "Room expired after inactivity");
                roomRepository.delete(room);
                log.info("Expired inactive room '{}'", room.getRoomCode());
            }
        }
    }

    private Room requireHost(String roomCode, String username) {
        String normalizedCode = normalizeCode(roomCode);
        Room room = roomRepository.findByRoomCodeWithOwner(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        if (!room.getOwner().getUsername().equals(username)) {
            throw new ForbiddenException("Only the room host can perform this action");
        }
        return room;
    }

    private RoomResponse toRoomResponse(Room room) {
        List<String> participantNames = participantRepository.findByRoomIdWithUser(room.getId())
                .stream()
                .map(p -> p.getUser().getUsername())
                .toList();
        String language = documentService.getLanguage(room.getRoomCode());
        return toRoomResponse(room, participantNames, language);
    }

    private RoomResponse toRoomResponse(Room room, List<String> participants, String language) {
        return RoomResponse.builder()
                .id(room.getId())
                .roomCode(room.getRoomCode())
                .name(room.getName())
                .ownerUsername(room.getOwner().getUsername())
                .ownerId(room.getOwner().getId())
                .createdAt(room.getCreatedAt())
                .participants(participants)
                .language(language)
                .locked(room.isLocked())
                .readOnly(room.isReadOnly())
                .build();
    }

    private String normalizeCode(String roomCode) {
        return roomCode == null ? "" : roomCode.trim().toUpperCase();
    }

    private String generateUniqueCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (roomRepository.existsByRoomCode(code));
        return code;
    }
}
