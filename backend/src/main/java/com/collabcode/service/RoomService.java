package com.collabcode.service;

import com.collabcode.dto.CreateRoomRequest;
import com.collabcode.dto.RoomResponse;
import com.collabcode.model.Room;
import com.collabcode.model.RoomParticipant;
import com.collabcode.model.User;
import com.collabcode.repository.RoomParticipantRepository;
import com.collabcode.repository.RoomRepository;
import com.collabcode.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final DocumentService documentService;

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 8;
    private final SecureRandom random = new SecureRandom();

    public RoomService(RoomRepository roomRepository,
                       RoomParticipantRepository participantRepository,
                       UserRepository userRepository,
                       DocumentService documentService) {
        this.roomRepository = roomRepository;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
        this.documentService = documentService;
    }

    @Transactional
    public RoomResponse createRoom(CreateRoomRequest request, String username) {
        User owner = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String roomCode = generateUniqueCode();

        Room room = Room.builder()
                .roomCode(roomCode)
                .name(request.getName())
                .owner(owner)
                .build();

        room = roomRepository.save(room);

        // Owner is automatically a participant
        RoomParticipant participant = RoomParticipant.builder()
                .room(room)
                .user(owner)
                .build();
        participantRepository.save(participant);

        return toRoomResponse(room);
    }

    @Transactional
    public RoomResponse joinRoom(String roomCode, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));

        if (!participantRepository.existsByRoomIdAndUserId(room.getId(), user.getId())) {
            RoomParticipant participant = RoomParticipant.builder()
                    .room(room)
                    .user(user)
                    .build();
            participantRepository.save(participant);
        }

        return toRoomResponse(room);
    }

    public RoomResponse getRoomByCode(String roomCode) {
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found"));
        return toRoomResponse(room);
    }

    public List<RoomResponse> getUserRooms(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        List<RoomParticipant> participations = participantRepository.findByUserId(user.getId());

        return participations.stream()
                .map(p -> toRoomResponse(p.getRoom()))
                .collect(Collectors.toList());
    }

    public boolean isUserInRoom(String roomCode, String username) {
        Room room = roomRepository.findByRoomCode(roomCode).orElse(null);
        if (room == null) return false;

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return false;

        return participantRepository.existsByRoomIdAndUserId(room.getId(), user.getId());
    }

    private RoomResponse toRoomResponse(Room room) {
        List<String> participantNames = participantRepository.findByRoomId(room.getId())
                .stream()
                .map(p -> p.getUser().getUsername())
                .collect(Collectors.toList());

        String language = documentService.getLanguage(room.getRoomCode());

        return RoomResponse.builder()
                .id(room.getId())
                .roomCode(room.getRoomCode())
                .name(room.getName())
                .ownerUsername(room.getOwner().getUsername())
                .ownerId(room.getOwner().getId())
                .createdAt(room.getCreatedAt())
                .participants(participantNames)
                .language(language)
                .build();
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
