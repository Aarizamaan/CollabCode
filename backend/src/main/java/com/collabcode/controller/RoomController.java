package com.collabcode.controller;

import com.collabcode.dto.CreateRoomRequest;
import com.collabcode.dto.JoinRoomRequest;
import com.collabcode.dto.RoomResponse;
import com.collabcode.dto.SnapshotSummaryDTO;
import com.collabcode.exception.ForbiddenException;
import com.collabcode.service.RoomService;
import com.collabcode.service.WsTicketService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final RoomService roomService;
    private final WsTicketService wsTicketService;

    public RoomController(RoomService roomService, WsTicketService wsTicketService) {
        this.roomService = roomService;
        this.wsTicketService = wsTicketService;
    }

    @PostMapping
    public ResponseEntity<RoomResponse> createRoom(
            @Valid @RequestBody CreateRoomRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(roomService.createRoom(request, userDetails.getUsername()));
    }

    @PostMapping("/join")
    public ResponseEntity<RoomResponse> joinRoom(
            @Valid @RequestBody JoinRoomRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(roomService.joinRoom(request.getRoomCode(), userDetails.getUsername()));
    }

    @GetMapping("/{roomCode}")
    public ResponseEntity<RoomResponse> getRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(roomService.getRoomByCode(roomCode, userDetails.getUsername()));
    }

    @GetMapping
    public ResponseEntity<List<RoomResponse>> getUserRooms(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(roomService.getUserRooms(userDetails.getUsername()));
    }

    @DeleteMapping("/{roomCode}")
    public ResponseEntity<Void> deleteRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetails userDetails) {
        roomService.deleteRoom(roomCode, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{roomCode}/leave")
    public ResponseEntity<Void> leaveRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetails userDetails) {
        roomService.leaveRoom(roomCode, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{roomCode}/lock")
    public ResponseEntity<RoomResponse> setLocked(
            @PathVariable String roomCode,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        boolean locked = Boolean.TRUE.equals(body.get("locked"));
        return ResponseEntity.ok(roomService.setLocked(roomCode, locked, userDetails.getUsername()));
    }

    @PatchMapping("/{roomCode}/read-only")
    public ResponseEntity<RoomResponse> setReadOnly(
            @PathVariable String roomCode,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        boolean readOnly = Boolean.TRUE.equals(body.get("readOnly"));
        return ResponseEntity.ok(roomService.setReadOnly(roomCode, readOnly, userDetails.getUsername()));
    }

    @PatchMapping("/{roomCode}/language")
    public ResponseEntity<Void> updateLanguage(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        String language = body.get("language");
        roomService.updateLanguage(roomCode, language, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{roomCode}/snapshots")
    public ResponseEntity<List<SnapshotSummaryDTO>> listSnapshots(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(roomService.getSnapshots(roomCode, userDetails.getUsername()));
    }

    @PostMapping("/{roomCode}/snapshots/{snapshotId}/restore")
    public ResponseEntity<Void> restoreSnapshot(
            @PathVariable String roomCode,
            @PathVariable Long snapshotId,
            @AuthenticationPrincipal UserDetails userDetails) {
        roomService.restoreSnapshot(roomCode, snapshotId, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{roomCode}/ws-ticket")
    public ResponseEntity<Map<String, String>> createWsTicket(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetails userDetails) {
        String normalizedCode = roomCode.trim().toUpperCase();
        if (!roomService.isUserInRoom(normalizedCode, userDetails.getUsername())) {
            throw new ForbiddenException("You are not a member of this room");
        }
        String ticket = wsTicketService.issueTicket(userDetails.getUsername(), normalizedCode);
        return ResponseEntity.ok(Map.of("ticket", ticket));
    }
}
