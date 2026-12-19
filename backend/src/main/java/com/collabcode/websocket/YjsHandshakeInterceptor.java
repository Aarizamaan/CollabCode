package com.collabcode.websocket;

import com.collabcode.service.RoomService;
import com.collabcode.service.WsTicketService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;
import java.util.Optional;

/**
 * Authenticates the single-use WebSocket ticket and verifies room membership
 * before HTTP upgrades to a WebSocket connection.
 */
@Component
public class YjsHandshakeInterceptor implements HandshakeInterceptor {

    public static final String ATTR_USERNAME = "username";
    public static final String ATTR_ROOM_CODE = "roomCode";

    private static final Logger log = LoggerFactory.getLogger(YjsHandshakeInterceptor.class);

    private final WsTicketService wsTicketService;
    private final RoomService roomService;

    public YjsHandshakeInterceptor(WsTicketService wsTicketService, RoomService roomService) {
        this.wsTicketService = wsTicketService;
        this.roomService = roomService;
    }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request,
                                   ServerHttpResponse response,
                                   WebSocketHandler wsHandler,
                                   Map<String, Object> attributes) {
        String path = request.getURI().getPath();
        String roomCode = extractRoomCode(path);
        if (roomCode == null || roomCode.isBlank()) {
            response.setStatusCode(HttpStatus.BAD_REQUEST);
            return false;
        }
        String normalizedRoomCode = roomCode.trim().toUpperCase();

        String ticket = UriComponentsBuilder.fromUri(request.getURI())
                .build()
                .getQueryParams()
                .getFirst("ticket");

        Optional<String> usernameOpt = wsTicketService.consumeTicket(ticket, normalizedRoomCode);
        if (usernameOpt.isEmpty()) {
            log.warn("Rejected WebSocket handshake: invalid or expired ticket for room '{}'", normalizedRoomCode);
            response.setStatusCode(HttpStatus.UNAUTHORIZED);
            return false;
        }

        String username = usernameOpt.get();
        if (!roomService.isUserInRoom(normalizedRoomCode, username)) {
            log.warn("Rejected WebSocket handshake: user '{}' is not a member of room '{}'", username, normalizedRoomCode);
            response.setStatusCode(HttpStatus.FORBIDDEN);
            return false;
        }

        attributes.put(ATTR_USERNAME, username);
        attributes.put(ATTR_ROOM_CODE, normalizedRoomCode);
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request,
                               ServerHttpResponse response,
                               WebSocketHandler wsHandler,
                               Exception exception) {
    }

    private String extractRoomCode(String path) {
        if (path == null) return null;
        String[] parts = path.split("/");
        if (parts.length >= 4) {
            return parts[3];
        }
        return null;
    }
}

