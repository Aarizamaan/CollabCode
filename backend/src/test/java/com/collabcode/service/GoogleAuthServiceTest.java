package com.collabcode.service;

import com.collabcode.dto.AuthResponse;
import com.collabcode.exception.ConflictException;
import com.collabcode.model.User;
import com.collabcode.repository.UserRepository;
import com.collabcode.security.JwtUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleAuthServiceTest {

    @Mock
    private UserRepository userRepository;

    private final JwtUtil jwtUtil = new JwtUtil(
            "dGVzdC1qd3Qtc2VjcmV0LWtleS10aGF0LWlzLW1vcmUtdGhhbi0zMi1ieXRlcy1sb25n",
            3600000L);

    @Test
    void provisionsNewGoogleUserAndGeneratesJwt() {
        GoogleAuthService service = new GoogleAuthService(
                userRepository, jwtUtil, new ObjectMapper(), "test-client") {
            @Override
            protected GoogleUserInfo verifyIdToken(String idToken) {
                return new GoogleUserInfo("sub-123", "alice@example.com", true, "Alice Dev");
            }
        };

        when(userRepository.findByGoogleSub("sub-123")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername("alicedev")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(42L);
            return u;
        });

        AuthResponse response = service.authenticateGoogleIdToken("dummy-token");
        assertEquals("alicedev", response.getUsername());
        assertEquals(42L, response.getUserId());
        assertTrue(jwtUtil.validateToken(response.getToken()));
    }

    @Test
    void preventsPreHijackAgainstExistingLocalAccount() {
        GoogleAuthService service = new GoogleAuthService(
                userRepository, jwtUtil, new ObjectMapper(), "test-client") {
            @Override
            protected GoogleUserInfo verifyIdToken(String idToken) {
                return new GoogleUserInfo("sub-999", "victim@example.com", true, "Victim");
            }
        };

        User localUser = User.builder()
                .id(7L)
                .username("attacker")
                .email("victim@example.com")
                .authProvider("LOCAL")
                .passwordHash("hashed")
                .build();

        when(userRepository.findByGoogleSub("sub-999")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("victim@example.com")).thenReturn(Optional.of(localUser));

        assertThrows(ConflictException.class,
                () -> service.authenticateGoogleIdToken("dummy-token"));
    }

    @Test
    void rejectsUnverifiedGoogleEmail() {
        GoogleAuthService service = new GoogleAuthService(
                userRepository, jwtUtil, new ObjectMapper(), "test-client") {
            @Override
            protected GoogleUserInfo verifyIdToken(String idToken) {
                return new GoogleUserInfo("sub-123", "unverified@example.com", false, "Bob");
            }
        };

        assertThrows(BadCredentialsException.class,
                () -> service.authenticateGoogleIdToken("dummy-token"));
    }
}
