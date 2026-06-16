package com.collabcode.controller;

import com.collabcode.dto.CreateRoomRequest;
import com.collabcode.dto.JoinRoomRequest;
import com.collabcode.dto.RoomResponse;
import com.collabcode.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @PostMapping
    public ResponseEntity<RoomResponse> createRoom(
            @Valid @RequestBody CreateRoomRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        RoomResponse room = roomService.createRoom(request, userDetails.getUsername());
        return ResponseEntity.ok(room);
    }

    @PostMapping("/join")
    public ResponseEntity<RoomResponse> joinRoom(
            @Valid @RequestBody JoinRoomRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        RoomResponse room = roomService.joinRoom(request.getRoomCode(), userDetails.getUsername());
        return ResponseEntity.ok(room);
    }

    @GetMapping("/{roomCode}")
    public ResponseEntity<RoomResponse> getRoom(@PathVariable String roomCode) {
        RoomResponse room = roomService.getRoomByCode(roomCode);
        return ResponseEntity.ok(room);
    }

    @GetMapping
    public ResponseEntity<List<RoomResponse>> getUserRooms(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<RoomResponse> rooms = roomService.getUserRooms(userDetails.getUsername());
        return ResponseEntity.ok(rooms);
    }
}
