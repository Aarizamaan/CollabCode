package com.collabcode.controller;

import com.collabcode.dto.ExecuteRequest;
import com.collabcode.dto.ExecuteResponse;
import com.collabcode.exception.ForbiddenException;
import com.collabcode.service.CodeExecutionService;
import com.collabcode.service.RateLimitService;
import com.collabcode.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/rooms")
public class ExecutionController {

    private final CodeExecutionService executionService;
    private final RoomService roomService;
    private final RateLimitService rateLimitService;
    private final int executePerMinute;

    public ExecutionController(CodeExecutionService executionService,
                               RoomService roomService,
                               RateLimitService rateLimitService,
                               @Value("${app.rate-limit.execute-per-minute:20}") int executePerMinute) {
        this.executionService = executionService;
        this.roomService = roomService;
        this.rateLimitService = rateLimitService;
        this.executePerMinute = executePerMinute;
    }

    @PostMapping("/execute")
    public ResponseEntity<ExecuteResponse> execute(
            @Valid @RequestBody ExecuteRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (!roomService.isUserInRoom(request.getRoomCode(), userDetails.getUsername())) {
            throw new ForbiddenException("You are not a member of this room");
        }
        rateLimitService.checkLimit("execute", userDetails.getUsername(), executePerMinute);
        return ResponseEntity.ok(
                executionService.execute(request.getLanguage(), request.getCode(), request.getStdin()));
    }
}
