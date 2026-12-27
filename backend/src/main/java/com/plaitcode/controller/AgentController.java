package com.plaitcode.controller;

import com.plaitcode.dto.AskAiRequest;
import com.plaitcode.dto.DebugJobResponse;
import com.plaitcode.dto.DebugRequest;
import com.plaitcode.exception.ForbiddenException;
import com.plaitcode.service.DebugAgentService;
import com.plaitcode.service.GeminiService;
import com.plaitcode.service.RateLimitService;
import com.plaitcode.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/agent")
public class AgentController {

    private final GeminiService geminiService;
    private final DebugAgentService debugAgentService;
    private final RoomService roomService;
    private final RateLimitService rateLimitService;
    private final int agentPerMinute;

    public AgentController(GeminiService geminiService,
                           DebugAgentService debugAgentService,
                           RoomService roomService,
                           RateLimitService rateLimitService,
                           @Value("${app.rate-limit.agent-per-minute:6}") int agentPerMinute) {
        this.geminiService = geminiService;
        this.debugAgentService = debugAgentService;
        this.roomService = roomService;
        this.rateLimitService = rateLimitService;
        this.agentPerMinute = agentPerMinute;
    }

    @PostMapping("/ask")
    public ResponseEntity<Map<String, String>> ask(
            @Valid @RequestBody AskAiRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (!roomService.isUserInRoom(request.getRoomCode(), userDetails.getUsername())) {
            throw new ForbiddenException("You are not a member of this room");
        }
        rateLimitService.checkLimit("agent", userDetails.getUsername(), agentPerMinute);
        String answer = geminiService.askAboutCode(
                request.getQuestion(), request.getLanguage(), request.getCode());
        return ResponseEntity.ok(Map.of("answer", answer));
    }

    @PostMapping("/debug")
    public ResponseEntity<DebugJobResponse> debug(
            @Valid @RequestBody DebugRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (!roomService.isUserInRoom(request.getRoomCode(), userDetails.getUsername())) {
            throw new ForbiddenException("You are not a member of this room");
        }
        rateLimitService.checkLimit("agent", userDetails.getUsername(), agentPerMinute);
        return ResponseEntity.accepted()
                .body(debugAgentService.startDebugJob(request, userDetails.getUsername()));
    }

    @GetMapping("/debug/{jobId}")
    public ResponseEntity<DebugJobResponse> getDebugStatus(
            @PathVariable String jobId,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(debugAgentService.getDebugJob(jobId, userDetails.getUsername()));
    }
}
