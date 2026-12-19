package com.collabcode.controller;

import com.collabcode.dto.AuthResponse;
import com.collabcode.dto.GoogleLoginRequest;
import com.collabcode.dto.LoginRequest;
import com.collabcode.dto.RegisterRequest;
import com.collabcode.service.AuthService;
import com.collabcode.service.GoogleAuthService;
import com.collabcode.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final int AUTH_REQUESTS_PER_MINUTE = 20;

    private final AuthService authService;
    private final GoogleAuthService googleAuthService;
    private final RateLimitService rateLimitService;

    public AuthController(AuthService authService,
                          GoogleAuthService googleAuthService,
                          RateLimitService rateLimitService) {
        this.authService = authService;
        this.googleAuthService = googleAuthService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest) {
        rateLimitService.checkLimit("auth", resolveClientKey(httpRequest), AUTH_REQUESTS_PER_MINUTE);
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        rateLimitService.checkLimit("auth", resolveClientKey(httpRequest), AUTH_REQUESTS_PER_MINUTE);
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleLogin(
            @Valid @RequestBody GoogleLoginRequest request,
            HttpServletRequest httpRequest) {
        rateLimitService.checkLimit("auth", resolveClientKey(httpRequest), AUTH_REQUESTS_PER_MINUTE);
        return ResponseEntity.ok(googleAuthService.authenticateGoogleIdToken(request.getCredential()));
    }

    private String resolveClientKey(HttpServletRequest request) {
        // Relies on server.forward-headers-strategy=native behind trusted reverse proxies
        return request.getRemoteAddr();
    }
}
