package com.collabcode.repository;

import com.collabcode.model.RoomParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomParticipantRepository extends JpaRepository<RoomParticipant, Long> {

    @Query("SELECT rp FROM RoomParticipant rp JOIN FETCH rp.user WHERE rp.room.id = :roomId")
    List<RoomParticipant> findByRoomIdWithUser(@Param("roomId") Long roomId);

    @Query("SELECT rp FROM RoomParticipant rp JOIN FETCH rp.room r JOIN FETCH r.owner WHERE rp.user.id = :userId ORDER BY r.lastActiveAt DESC")
    List<RoomParticipant> findByUserIdWithRoomAndOwner(@Param("userId") Long userId);

    @Query("SELECT rp.room.id, u.username FROM RoomParticipant rp JOIN rp.user u WHERE rp.room.id IN :roomIds")
    List<Object[]> findUsernamesByRoomIds(@Param("roomIds") List<Long> roomIds);

    List<RoomParticipant> findByRoomId(Long roomId);

    List<RoomParticipant> findByUserId(Long userId);

    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    void deleteByRoomIdAndUserId(Long roomId, Long userId);
}
