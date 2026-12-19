package com.collabcode.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Issues short-lived single-use tickets for WebSocket handshakes so raw JWTs
 * never appear in WebSocket URLs or server/proxy logs.
 */
@Service
public class WsTicketService {

    private static final long TICKET_TTL_SECONDS = 30L;

    private final Map<String, TicketEntry> tickets = new ConcurrentHashMap<>();

    public String issueTicket(String username, String roomCode) {
        String ticket = UUID.randomUUID().toString();
        tickets.put(ticket, new TicketEntry(username, roomCode, Instant.now().plusSeconds(TICKET_TTL_SECONDS)));
        return ticket;
    }

    public Optional<String> consumeTicket(String ticket, String roomCode) {
        if (ticket == null || ticket.isBlank() || roomCode == null) {
            return Optional.empty();
        }
        TicketEntry entry = tickets.remove(ticket);
        if (entry == null) {
            return Optional.empty();
        }
        if (Instant.now().isAfter(entry.expiresAt()) || !entry.roomCode().equals(roomCode)) {
            return Optional.empty();
        }
        return Optional.of(entry.username());
    }

    @Scheduled(fixedDelay = 60_000)
    public void pruneExpired() {
        Instant now = Instant.now();
        tickets.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
    }

    private record TicketEntry(String username, String roomCode, Instant expiresAt) {
    }
}

