package com.collabcode.service;

import com.collabcode.model.DocumentSnapshot;
import com.collabcode.model.Room;
import com.collabcode.repository.DocumentSnapshotRepository;
import com.collabcode.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;

@Service
public class DocumentService {

    public static final Set<String> SUPPORTED_LANGUAGES =
            Set.of("javascript", "python", "java", "cpp");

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
        return snapshotRepository.findByRoomId(room.getId());
    }

    @Transactional
    public void saveSnapshot(String roomCode, byte[] documentData) {
        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found: " + roomCode));

        Optional<DocumentSnapshot> existing = snapshotRepository.findByRoomId(room.getId());

        if (existing.isPresent()) {
            DocumentSnapshot snapshot = existing.get();
            snapshot.setDocumentData(documentData);
            snapshotRepository.save(snapshot);
        } else {
            DocumentSnapshot snapshot = DocumentSnapshot.builder()
                    .room(room)
                    .documentData(documentData)
                    .language("javascript")
                    .build();
            snapshotRepository.save(snapshot);
        }
    }

    public boolean isSupportedLanguage(String language) {
        return language != null && SUPPORTED_LANGUAGES.contains(language);
    }

    @Transactional
    public void updateLanguage(String roomCode, String language) {
        if (!isSupportedLanguage(language)) {
            throw new IllegalArgumentException("Unsupported language: " + language);
        }

        Room room = roomRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new IllegalArgumentException("Room not found: " + roomCode));

        Optional<DocumentSnapshot> existing = snapshotRepository.findByRoomId(room.getId());

        if (existing.isPresent()) {
            DocumentSnapshot snapshot = existing.get();
            snapshot.setLanguage(language);
            snapshotRepository.save(snapshot);
        } else {
            DocumentSnapshot snapshot = DocumentSnapshot.builder()
                    .room(room)
                    .language(language)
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
