package com.collabcode.service;

import com.collabcode.dto.ExecuteResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Service
public class CodeExecutionService {

    private static final Logger log = LoggerFactory.getLogger(CodeExecutionService.class);
    private static final String WANDBOX_URL = "https://wandbox.org/api/compile.json";
    private static final int MAX_OUTPUT_CHARS = 16_000;

    private static final Map<String, String> WANDBOX_COMPILERS = Map.ofEntries(
            Map.entry("javascript", "nodejs-20.17.0"),
            Map.entry("typescript", "typescript-5.6.2"),
            Map.entry("python", "cpython-3.12.7"),
            Map.entry("java", "openjdk-jdk-22+36"),
            Map.entry("cpp", "gcc-head"),
            Map.entry("c", "gcc-head-c"),
            Map.entry("csharp", "mono-6.12.0.199"),
            Map.entry("go", "go-1.23.2"),
            Map.entry("rust", "rust-1.82.0"),
            Map.entry("swift", "swift-6.0.1"),
            Map.entry("ruby", "ruby-3.3.5"),
            Map.entry("php", "php-8.3.12"),
            Map.entry("sql", "sqlite-3.46.1"),
            Map.entry("bash", "bash")
    );

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public CodeExecutionService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(20));
        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public boolean isRunnable(String language) {
        return language != null && WANDBOX_COMPILERS.containsKey(language);
    }

    public ExecuteResponse execute(String language, String code, String stdin) {
        String compiler = WANDBOX_COMPILERS.get(language);
        if (compiler == null) {
            throw new IllegalArgumentException("Language '" + language + "' is editor-only and cannot be executed.");
        }

        long start = System.currentTimeMillis();
        Map<String, Object> body = new HashMap<>();
        body.put("compiler", compiler);
        body.put("code", code);
        body.put("stdin", stdin != null ? stdin : "");
        body.put("save", false);

        try {
            String raw = restClient.post()
                    .uri(WANDBOX_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            long elapsed = System.currentTimeMillis() - start;
            JsonNode root = objectMapper.readTree(raw);

            int exitCode = parseExitCode(root.path("status").asText("1"));
            String stdout = truncate(root.path("program_output").asText(""));
            String stderr = truncate(root.path("program_error").asText(""));
            String compilerOut = truncate(
                    (root.path("compiler_output").asText("") + "\n" + root.path("compiler_error").asText("")).trim()
            );

            String statusLabel = exitCode == 0
                    ? "Accepted"
                    : (!compilerOut.isEmpty() && stdout.isEmpty() && stderr.isEmpty()
                        ? "Compilation Error"
                        : "Runtime Error");

            return ExecuteResponse.builder()
                    .status(statusLabel)
                    .stdout(stdout)
                    .stderr(stderr)
                    .compilerOutput(compilerOut)
                    .exitCode(exitCode)
                    .executionTimeMs(elapsed)
                    .build();
        } catch (Exception ex) {
            long elapsed = System.currentTimeMillis() - start;
            log.warn("Wandbox execution failed for {}: {}", language, ex.getMessage());
            return ExecuteResponse.builder()
                    .status("Execution Service Error")
                    .stdout("")
                    .stderr("Unable to reach execution sandbox: " + ex.getMessage())
                    .compilerOutput("")
                    .exitCode(1)
                    .executionTimeMs(elapsed)
                    .build();
        }
    }

    private int parseExitCode(String status) {
        try {
            return Integer.parseInt(status.trim());
        } catch (NumberFormatException ex) {
            return 1;
        }
    }

    private String truncate(String value) {
        if (value == null) return "";
        if (value.length() <= MAX_OUTPUT_CHARS) return value;
        return value.substring(0, MAX_OUTPUT_CHARS) + "\n... [output truncated]";
    }
}

