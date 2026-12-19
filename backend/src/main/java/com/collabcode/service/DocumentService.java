package com.collabcode.service;

import com.collabcode.dto.SnapshotSummaryDTO;
import com.collabcode.exception.ResourceNotFoundException;
import com.collabcode.model.DocumentSnapshot;
import com.collabcode.model.Room;
import com.collabcode.repository.DocumentSnapshotRepository;
import com.collabcode.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class DocumentService {

    public static final Set<String> SUPPORTED_LANGUAGES = Set.of(
            "javascript", "typescript", "python", "java", "cpp",
            "c", "csharp", "go", "rust", "swift",
            "ruby", "php", "sql", "bash",
            "kotlin", "html", "css", "json", "markdown", "yaml"
    );

    private static final int MAX_SNAPSHOTS_PER_ROOM = 25;

    private final DocumentSnapshotRepository snapshotRepository;
    private final RoomRepository roomRepository;

    public DocumentService(DocumentSnapshotRepository snapshotRepository,
                           RoomRepository roomRepository) {
        this.snapshotRepository = snapshotRepository;
        this.roomRepository = roomRepository;
    }

    public Optional<DocumentSnapshot> getSnapshot(String roomCode) {
        Room room = roomRepository.findByRoomCode(roomCode).orElse(null);
        if (room == null) return Optional.empty();
        return snapshotRepository.findFirstByRoomIdOrderByCreatedAtDescIdDesc(room.getId());
    }

    @Transactional
    public DocumentSnapshot saveSnapshot(String roomCode, byte[] documentData) {
        return saveSnapshot(roomCode, documentData, null, null, "auto");
    }

    @Transactional
    public DocumentSnapshot saveSnapshot(String roomCode,
                                         byte[] documentData,
                                         String language,
                                         String createdBy,
                                         String label) {
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + roomCode));

        String resolvedLanguage = isSupportedLanguage(language)
                ? language
                : snapshotRepository.findFirstByRoomIdOrderByCreatedAtDescIdDesc(room.getId())
                        .map(DocumentSnapshot::getLanguage)
                        .filter(this::isSupportedLanguage)
                        .orElse("javascript");

        DocumentSnapshot snapshot = DocumentSnapshot.builder()
                .room(room)
                .documentData(documentData)
                .language(resolvedLanguage)
                .createdBy(createdBy)
                .label(label)
                .build();

        DocumentSnapshot saved = snapshotRepository.save(snapshot);
        pruneOldSnapshots(room.getId());
        roomRepository.touchLastActiveAt(roomCode, java.time.Instant.now());
        return saved;
    }

    private void pruneOldSnapshots(Long roomId) {
        List<DocumentSnapshot> all = snapshotRepository.findByRoomIdOrderByCreatedAtDescIdDesc(roomId);
        if (all.size() > MAX_SNAPSHOTS_PER_ROOM) {
            snapshotRepository.deleteAllInBatch(all.subList(MAX_SNAPSHOTS_PER_ROOM, all.size()));
        }
    }

    public List<SnapshotSummaryDTO> listSnapshots(String roomCode) {
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + roomCode));

        return snapshotRepository.findTop25ByRoomIdOrderByCreatedAtDescIdDesc(room.getId())
                .stream()
                .map(s -> SnapshotSummaryDTO.builder()
                        .id(s.getId())
                        .language(isSupportedLanguage(s.getLanguage()) ? s.getLanguage() : "javascript")
                        .createdBy(s.getCreatedBy())
                        .label(s.getLabel())
                        .createdAt(s.getCreatedAt())
                        .build())
                .toList();
    }

    public DocumentSnapshot getSnapshotById(String roomCode, Long snapshotId) {
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + roomCode));
        DocumentSnapshot snapshot = snapshotRepository.findById(snapshotId)
                .orElseThrow(() -> new ResourceNotFoundException("Snapshot not found"));
        if (!snapshot.getRoom().getId().equals(room.getId())) {
            throw new ResourceNotFoundException("Snapshot not found in room " + roomCode);
        }
        return snapshot;
    }

    public boolean isSupportedLanguage(String language) {
        return language != null && SUPPORTED_LANGUAGES.contains(language);
    }

    @Transactional
    public void updateLanguage(String roomCode, String language, String updatedBy) {
        if (!isSupportedLanguage(language)) {
            throw new IllegalArgumentException("Unsupported language: " + language);
        }
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found: " + roomCode));

        Optional<DocumentSnapshot> latest = snapshotRepository.findFirstByRoomIdOrderByCreatedAtDescIdDesc(room.getId());
        if (latest.isPresent()) {
            DocumentSnapshot snapshot = latest.get();
            snapshot.setLanguage(language);
            snapshotRepository.save(snapshot);
        } else {
            DocumentSnapshot snapshot = DocumentSnapshot.builder()
                    .room(room)
                    .language(language)
                    .createdBy(updatedBy)
                    .label("language")
                    .build();
            snapshotRepository.save(snapshot);
        }
    }

    public String getLanguage(String roomCode) {
        return getSnapshot(roomCode)
                .map(DocumentSnapshot::getLanguage)
                .filter(this::isSupportedLanguage)
                .orElse("javascript");
    }
}
