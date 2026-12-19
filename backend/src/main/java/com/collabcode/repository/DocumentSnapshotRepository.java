package com.collabcode.repository;

import com.collabcode.model.DocumentSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DocumentSnapshotRepository extends JpaRepository<DocumentSnapshot, Long> {

    Optional<DocumentSnapshot> findFirstByRoomIdOrderByCreatedAtDescIdDesc(Long roomId);

    List<DocumentSnapshot> findTop25ByRoomIdOrderByCreatedAtDescIdDesc(Long roomId);

    List<DocumentSnapshot> findByRoomIdOrderByCreatedAtDescIdDesc(Long roomId);

    @Query(value = """
            SELECT ds.room_id, ds.language
            FROM document_snapshots ds
            INNER JOIN (
                SELECT room_id, MAX(id) AS max_id
                FROM document_snapshots
                WHERE room_id IN (:roomIds)
                GROUP BY room_id
            ) latest ON ds.id = latest.max_id
            """, nativeQuery = true)
    List<Object[]> findLatestLanguagesByRoomIds(@Param("roomIds") List<Long> roomIds);

    void deleteByRoomId(Long roomId);
}
