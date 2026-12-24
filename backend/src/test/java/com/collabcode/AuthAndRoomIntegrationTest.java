package com.collabcode;

import com.collabcode.dto.AuthResponse;
import com.collabcode.dto.RoomResponse;
import com.collabcode.websocket.yjs.YjsProtocol;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthAndRoomIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void healthEndpointIsPublic() throws Exception {
        HttpResponse<String> res = get("/api/health", null);
        assertEquals(200, res.statusCode());
        JsonNode json = objectMapper.readTree(res.body());
        assertEquals("ok", json.get("status").asText());
    }

    @Test
    void enforcesAuthRoomMembershipHostControlsAndWebSocketRelay() throws Exception {
        AuthResponse alice = registerUser("alice_it", "alice_it@example.com", "secret123");
        AuthResponse bob = registerUser("bob_it", "bob_it@example.com", "secret123");
        AuthResponse charlie = registerUser("charlie_it", "charlie_it@example.com", "secret123");

        // Wrong password returns 401
        HttpResponse<String> badLogin = post(
                "/api/auth/login",
                Map.of("username", "alice_it", "password", "wrongpass"),
                null);
        assertEquals(401, badLogin.statusCode());

        // Alice creates room
        HttpResponse<String> createRes = post(
                "/api/rooms", Map.of("name", "Pair Session"), alice.getToken());
        assertEquals(200, createRes.statusCode());
        RoomResponse createdRoom = objectMapper.readValue(createRes.body(), RoomResponse.class);
        String roomCode = createdRoom.getRoomCode();

        // Bob (non-member) cannot read room, get WS ticket, execute code, or call AI agent
        assertEquals(403, get("/api/rooms/" + roomCode, bob.getToken()).statusCode());
        assertEquals(403, post("/api/rooms/" + roomCode + "/ws-ticket", Map.of(), bob.getToken()).statusCode());
        assertEquals(403, post("/api/rooms/execute",
                Map.of("roomCode", roomCode, "language", "python", "code", "print(1)"), bob.getToken()).statusCode());
        assertEquals(403, post("/api/agent/debug",
                Map.of("roomCode", roomCode, "language", "python", "code", "print(1)"), bob.getToken()).statusCode());

        // WebSocket handshake with invalid ticket must be rejected before upgrade
        StandardWebSocketClient wsClient = new StandardWebSocketClient();
        assertThrows(ExecutionException.class, () -> wsClient.execute(
                new BinaryWebSocketHandler() {},
                "ws://localhost:" + port + "/ws/yjs/" + roomCode + "?ticket=invalid-ticket"
        ).get(5, TimeUnit.SECONDS));

        // Bob joins room, then both connect via WebSocket and exchange valid Yjs binary update
        HttpResponse<String> joinRes = post(
                "/api/rooms/join", Map.of("roomCode", roomCode), bob.getToken());
        assertEquals(200, joinRes.statusCode());

        String aliceTicket = fetchWsTicket(roomCode, alice.getToken());
        String bobTicket = fetchWsTicket(roomCode, bob.getToken());

        CompletableFuture<byte[]> aliceInitFuture = new CompletableFuture<>();
        CompletableFuture<byte[]> bobInitFuture = new CompletableFuture<>();
        CompletableFuture<byte[]> bobUpdateFuture = new CompletableFuture<>();
        CompletableFuture<String> bobControlFuture = new CompletableFuture<>();

        WebSocketSession aliceWs = wsClient.execute(new BinaryWebSocketHandler() {
            @Override
            protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) {
                byte[] bytes = new byte[message.getPayload().remaining()];
                message.getPayload().get(bytes);
                if (bytes[0] == YjsProtocol.MSG_INIT_STATE) {
                    aliceInitFuture.complete(bytes);
                }
            }
        }, "ws://localhost:" + port + "/ws/yjs/" + roomCode + "?ticket=" + aliceTicket).get(5, TimeUnit.SECONDS);

        WebSocketSession bobWs = wsClient.execute(new BinaryWebSocketHandler() {
            @Override
            protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) {
                byte[] bytes = new byte[message.getPayload().remaining()];
                message.getPayload().get(bytes);
                if (bytes[0] == YjsProtocol.MSG_INIT_STATE) {
                    bobInitFuture.complete(bytes);
                } else if (bytes[0] == YjsProtocol.MSG_SYNC_UPDATE) {
                    bobUpdateFuture.complete(bytes);
                } else if (bytes[0] == YjsProtocol.MSG_CONTROL_EVENT) {
                    String json = new String(bytes, 1, bytes.length - 1, StandardCharsets.UTF_8);
                    if (!json.contains("REQUEST_AWARENESS")) {
                        bobControlFuture.complete(json);
                    }
                }
            }
        }, "ws://localhost:" + port + "/ws/yjs/" + roomCode + "?ticket=" + bobTicket).get(5, TimeUnit.SECONDS);

        assertNotNull(aliceInitFuture.get(5, TimeUnit.SECONDS));
        assertNotNull(bobInitFuture.get(5, TimeUnit.SECONDS));

        // Alice sends a valid Yjs binary sync update and Bob receives it
        byte[] sampleUpdate = new byte[]{0x01, 0x01, 0x00, 0x00};
        byte[] frame = new byte[1 + sampleUpdate.length];
        frame[0] = YjsProtocol.MSG_SYNC_UPDATE;
        System.arraycopy(sampleUpdate, 0, frame, 1, sampleUpdate.length);
        aliceWs.sendMessage(new BinaryMessage(frame));

        byte[] relayed = bobUpdateFuture.get(5, TimeUnit.SECONDS);
        assertEquals(YjsProtocol.MSG_SYNC_UPDATE, relayed[0]);
        assertEquals(1 + 8 + sampleUpdate.length, relayed.length);

        // Alice locks room -> Charlie cannot join (403)
        assertEquals(200, patch("/api/rooms/" + roomCode + "/lock", Map.of("locked", true), alice.getToken()).statusCode());
        assertEquals(403, post("/api/rooms/join", Map.of("roomCode", roomCode), charlie.getToken()).statusCode());

        // Alice enables host-only editing -> Bob cannot toggle it (403) and receives control event
        assertEquals(403, patch("/api/rooms/" + roomCode + "/read-only", Map.of("readOnly", true), bob.getToken()).statusCode());
        assertEquals(200, patch("/api/rooms/" + roomCode + "/read-only", Map.of("readOnly", true), alice.getToken()).statusCode());

        // First control event may be ROOM_LOCKED or READ_ONLY_CHANGED depending on ordering
        String controlJson = bobControlFuture.get(5, TimeUnit.SECONDS);
        assertTrue(controlJson.contains("ROOM_LOCKED") || controlJson.contains("READ_ONLY_CHANGED"));

        aliceWs.close();
        bobWs.close();
    }

    private AuthResponse registerUser(String username, String email, String password) throws Exception {
        HttpResponse<String> res = post(
                "/api/auth/register",
                Map.of("username", username, "email", email, "password", password),
                null);
        assertEquals(200, res.statusCode());
        return objectMapper.readValue(res.body(), AuthResponse.class);
    }

    private String fetchWsTicket(String roomCode, String token) throws Exception {
        HttpResponse<String> res = post("/api/rooms/" + roomCode + "/ws-ticket", Map.of(), token);
        assertEquals(200, res.statusCode());
        return objectMapper.readTree(res.body()).get("ticket").asText();
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .GET();
        if (token != null) builder.header("Authorization", "Bearer " + token);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path, Object body, String token) throws Exception {
        return sendWithBody("POST", path, body, token);
    }

    private HttpResponse<String> patch(String path, Object body, String token) throws Exception {
        return sendWithBody("PATCH", path, body, token);
    }

    private HttpResponse<String> sendWithBody(String method, String path, Object body, String token) throws Exception {
        String json = objectMapper.writeValueAsString(body);
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(json));
        if (token != null) builder.header("Authorization", "Bearer " + token);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}
