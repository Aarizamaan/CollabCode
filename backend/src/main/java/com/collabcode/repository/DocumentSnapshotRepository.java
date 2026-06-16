package com.collabcode.repository;

import com.collabcode.model.DocumentSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface DocumentSnapshotRepository extends JpaRepository<DocumentSnapshot, Long> {

    Optional<DocumentSnapshot> findByRoomId(Long roomId);

    void deleteByRoomId(Long roomId);
}
