package com.collabcode.repository;

import com.collabcode.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByRoomCode(String roomCode);

    @Query("SELECT r FROM Room r JOIN FETCH r.owner WHERE r.roomCode = :roomCode")
    Optional<Room> findByRoomCodeWithOwner(@Param("roomCode") String roomCode);

    List<Room> findByOwnerId(Long ownerId);

    boolean existsByRoomCode(String roomCode);

    @Modifying
    @Query("UPDATE Room r SET r.lastActiveAt = :now WHERE r.roomCode = :roomCode")
    void touchLastActiveAt(@Param("roomCode") String roomCode, @Param("now") Instant now);
}
