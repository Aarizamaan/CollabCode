package com.collabcode.service;

import com.collabcode.dto.AuthResponse;
import com.collabcode.exception.ConflictException;
import com.collabcode.model.User;
import com.collabcode.repository.UserRepository;
import com.collabcode.security.JwtUtil;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwsHeader;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.LocatorAdapter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigInteger;
import java.security.Key;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GoogleAuthService {

    private static final String GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final String googleClientId;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    private volatile Map<String, PublicKey> cachedKeys = new ConcurrentHashMap<>();
    private volatile Instant keysFetchedAt = Instant.EPOCH;

    public GoogleAuthService(UserRepository userRepository,
                             JwtUtil jwtUtil,
                             ObjectMapper objectMapper,
                             @Value("${app.google.client-id:}") String googleClientId) {
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.objectMapper = objectMapper;
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.restClient = RestClient.create();
    }

    @Transactional
    public AuthResponse authenticateGoogleIdToken(String idToken) {
        if (googleClientId.isEmpty()) {
            throw new IllegalStateException("Google OAuth is not configured on the server");
        }

        GoogleUserInfo info = verifyIdToken(idToken);
        if (!info.emailVerified()) {
            throw new BadCredentialsException("Google account email is not verified");
        }

        User user = findOrProvisionUser(info);
        String jwt = jwtUtil.generateToken(user.getUsername());

        return AuthResponse.builder()
                .token(jwt)
                .username(user.getUsername())
                .email(user.getEmail())
                .userId(user.getId())
                .build();
    }

    protected GoogleUserInfo verifyIdToken(String idToken) {
        try {
            Claims claims = Jwts.parser()
                    .keyLocator(new LocatorAdapter<Key>() {
                        @Override
                        protected Key locate(JwsHeader header) {
                            String kid = header.getKeyId();
                            if (kid == null) return null;
                            return resolveGooglePublicKey(kid);
                        }
                    })
                    .build()
                    .parseSignedClaims(idToken)
                    .getPayload();

            String issuer = claims.getIssuer();
            if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
                throw new BadCredentialsException("Invalid Google token issuer");
            }

            Set<String> audiences = claims.getAudience();
            if (audiences == null || !audiences.contains(googleClientId)) {
                throw new BadCredentialsException("Invalid Google token audience");
            }

            String sub = claims.getSubject();
            String email = claims.get("email", String.class);
            Boolean emailVerified = claims.get("email_verified", Boolean.class);
            String name = claims.get("name", String.class);

            if (sub == null || email == null) {
                throw new BadCredentialsException("Missing required claims in Google token");
            }

            return new GoogleUserInfo(sub, email.toLowerCase(), Boolean.TRUE.equals(emailVerified), name);
        } catch (JwtException | IllegalArgumentException ex) {
            throw new BadCredentialsException("Invalid Google ID token");
        }
    }

    private PublicKey resolveGooglePublicKey(String kid) {
        PublicKey key = cachedKeys.get(kid);
        if (key != null && Instant.now().isBefore(keysFetchedAt.plusSeconds(3600))) {
            return key;
        }
        refreshJwks();
        return cachedKeys.get(kid);
    }

    private synchronized void refreshJwks() {
        try {
            String body = restClient.get()
                    .uri(GOOGLE_JWKS_URL)
                    .retrieve()
                    .body(String.class);
            JsonNode root = objectMapper.readTree(body);
            JsonNode keysNode = root.get("keys");
            if (keysNode == null || !keysNode.isArray()) {
                return;
            }
            Map<String, PublicKey> next = new ConcurrentHashMap<>();
            KeyFactory factory = KeyFactory.getInstance("RSA");
            Base64.Decoder urlDecoder = Base64.getUrlDecoder();

            for (JsonNode jwk : keysNode) {
                if (!"RSA".equals(jwk.path("kty").asText())) continue;
                String kid = jwk.path("kid").asText();
                byte[] nBytes = urlDecoder.decode(jwk.path("n").asText());
                byte[] eBytes = urlDecoder.decode(jwk.path("e").asText());
                RSAPublicKeySpec spec = new RSAPublicKeySpec(new BigInteger(1, nBytes), new BigInteger(1, eBytes));
                next.put(kid, factory.generatePublic(spec));
            }
            this.cachedKeys = next;
            this.keysFetchedAt = Instant.now();
        } catch (Exception ex) {
            throw new BadCredentialsException("Unable to verify Google credentials right now");
        }
    }

    private User findOrProvisionUser(GoogleUserInfo info) {
        Optional<User> bySub = userRepository.findByGoogleSub(info.sub());
        if (bySub.isPresent()) {
            return bySub.get();
        }

        Optional<User> byEmail = userRepository.findByEmail(info.email());
        if (byEmail.isPresent()) {
            User existing = byEmail.get();
            if (!"GOOGLE".equals(existing.getAuthProvider())) {
                throw new ConflictException(
                        "An account with this email already exists. Please sign in with your username and password.");
            }
            existing.setGoogleSub(info.sub());
            return userRepository.save(existing);
        }

        String uniqueUsername = generateUniqueUsername(info);
        User created = User.builder()
                .username(uniqueUsername)
                .email(info.email())
                .googleSub(info.sub())
                .authProvider("GOOGLE")
                .build();
        return userRepository.save(created);
    }

    private String generateUniqueUsername(GoogleUserInfo info) {
        String raw = info.name() != null && !info.name().isBlank()
                ? info.name()
                : info.email().substring(0, info.email().indexOf('@'));
        String base = raw.toLowerCase().replaceAll("[^a-z0-9_]", "");
        if (base.length() < 3) {
            base = "user" + base;
        }
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUsername(candidate)) {
            candidate = base + "_" + suffix++;
        }
        return candidate;
    }

    public record GoogleUserInfo(String sub, String email, boolean emailVerified, String name) {
    }
}

