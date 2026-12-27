package com.plaitcode.service;

import com.plaitcode.dto.ExecuteResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Service
public class CodeExecutionService {

    private static final Logger log = LoggerFactory.getLogger(CodeExecutionService.class);
    private static final String WANDBOX_URL = "https://wandbox.org/api/compile.json";
    private static final String GODBOLT_URL_TEMPLATE = "https://godbolt.org/api/compiler/%s/compile";
    private static final String CODAPI_URL = "https://api.codapi.org/v1/exec";
    private static final long WANDBOX_COOLDOWN_MS = 5 * 60 * 1000L;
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

    // Compiler Explorer execution targets (supports stdin + separated compiler diagnostics)
    private static final Map<String, String> GODBOLT_COMPILERS = Map.ofEntries(
            Map.entry("cpp", "g141"),
            Map.entry("c", "cg141"),
            Map.entry("python", "python312"),
            Map.entry("java", "java2002"),
            Map.entry("rust", "r1810"),
            Map.entry("ruby", "ruby324"),
            Map.entry("swift", "swift603"),
            Map.entry("javascript", "v8113")
    );

    // Codapi fallback sandboxes (covers all 14 runnable languages behind nginx without Cloudflare)
    private static final Map<String, String> CODAPI_SANDBOXES = Map.ofEntries(
            Map.entry("javascript", "typescript"),
            Map.entry("typescript", "typescript"),
            Map.entry("python", "python"),
            Map.entry("java", "java"),
            Map.entry("cpp", "cpp"),
            Map.entry("c", "gcc"),
            Map.entry("csharp", "dotnet"),
            Map.entry("go", "go"),
            Map.entry("rust", "rust"),
            Map.entry("swift", "swift"),
            Map.entry("ruby", "ruby"),
            Map.entry("php", "php"),
            Map.entry("sql", "sqlite"),
            Map.entry("bash", "shell")
    );

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private volatile long wandboxBlockedUntilMs = 0L;

    @Autowired
    public CodeExecutionService(ObjectMapper objectMapper) {
        this(objectMapper, defaultRestClient());
    }

    CodeExecutionService(ObjectMapper objectMapper, RestClient restClient) {
        this.objectMapper = objectMapper;
        this.restClient = restClient;
    }

    private static RestClient defaultRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(20));
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent", "PlaitCode/1.1")
                .build();
    }

    public boolean isRunnable(String language) {
        return language != null && WANDBOX_COMPILERS.containsKey(language);
    }

    public ExecuteResponse execute(String language, String code, String stdin) {
        if (!isRunnable(language)) {
            throw new IllegalArgumentException("Language '" + language + "' is editor-only and cannot be executed.");
        }

        long start = System.currentTimeMillis();
        String safeStdin = stdin != null ? stdin : "";
        StringBuilder failures = new StringBuilder();

        // 1. Primary: Wandbox (skip temporarily if recent 403/Cloudflare block)
        if (System.currentTimeMillis() >= wandboxBlockedUntilMs) {
            ExecuteResponse wandboxResult = tryWandbox(language, code, safeStdin, start, failures);
            if (wandboxResult != null) {
                return wandboxResult;
            }
        }

        // 2. Fallback 1: Compiler Explorer (preserves stdin and separated compiler errors)
        if (GODBOLT_COMPILERS.containsKey(language)) {
            ExecuteResponse godboltResult = tryGodbolt(language, code, safeStdin, start, failures);
            if (godboltResult != null) {
                return godboltResult;
            }
        }

        // 3. Fallback 2: Codapi (covers all 14 languages without Cloudflare challenges)
        if (CODAPI_SANDBOXES.containsKey(language)) {
            ExecuteResponse codapiResult = tryCodapi(language, code, start, failures);
            if (codapiResult != null) {
                return codapiResult;
            }
        }

        long elapsed = System.currentTimeMillis() - start;
        return ExecuteResponse.builder()
                .status("Execution Service Error")
                .stdout("")
                .stderr("Unable to reach execution sandbox: " + failures.toString().trim())
                .compilerOutput("")
                .exitCode(1)
                .executionTimeMs(elapsed)
                .build();
    }

    private ExecuteResponse tryWandbox(String language, String code, String stdin, long start, StringBuilder failures) {
        String compiler = WANDBOX_COMPILERS.get(language);
        Map<String, Object> body = new HashMap<>();
        body.put("compiler", compiler);
        body.put("code", code);
        body.put("stdin", stdin);
        body.put("save", false);

        try {
            String raw = restClient.post()
                    .uri(WANDBOX_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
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
        } catch (HttpClientErrorException.Forbidden ex) {
            wandboxBlockedUntilMs = System.currentTimeMillis() + WANDBOX_COOLDOWN_MS;
            log.warn("Wandbox returned 403 Forbidden (likely Cloudflare block); switching to fallback sandboxes for 5m.");
            failures.append("Wandbox 403; ");
            return null;
        } catch (Exception ex) {
            log.warn("Wandbox execution failed for {}: {}", language, ex.getMessage());
            failures.append("Wandbox: ").append(ex.getMessage()).append("; ");
            return null;
        }
    }

    private ExecuteResponse tryGodbolt(String language, String code, String stdin, long start, StringBuilder failures) {
        String compilerId = GODBOLT_COMPILERS.get(language);
        Map<String, Object> compilerOptions = new HashMap<>();
        compilerOptions.put("executorRequest", true);
        Map<String, Object> execParams = new HashMap<>();
        execParams.put("stdin", stdin);
        Map<String, Object> options = new HashMap<>();
        options.put("compilerOptions", compilerOptions);
        options.put("executeParameters", execParams);

        Map<String, Object> body = new HashMap<>();
        body.put("source", code);
        body.put("options", options);
        body.put("allowStoreCodeDebug", false);

        try {
            String raw = restClient.post()
                    .uri(String.format(GODBOLT_URL_TEMPLATE, compilerId))
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            long elapsed = System.currentTimeMillis() - start;
            JsonNode root = objectMapper.readTree(raw);

            JsonNode buildResult = root.path("buildResult");
            int buildCode = buildResult.path("code").asInt(0);
            boolean didExecute = root.path("didExecute").asBoolean(false);
            String compilerOut = truncate(joinGodboltLines(buildResult.path("stderr")));

            if (!didExecute && buildCode != 0) {
                return ExecuteResponse.builder()
                        .status("Compilation Error")
                        .stdout("")
                        .stderr("")
                        .compilerOutput(compilerOut.isEmpty() ? "Compilation failed (exit " + buildCode + ")" : compilerOut)
                        .exitCode(buildCode)
                        .executionTimeMs(elapsed)
                        .build();
            }

            if (!didExecute && root.path("code").asInt(-1) < 0) {
                failures.append("Godbolt unavailable for ").append(language).append("; ");
                return null;
            }

            int exitCode = root.path("code").asInt(1);
            String stdout = truncate(joinGodboltLines(root.path("stdout")));
            String stderr = truncate(joinGodboltLines(root.path("stderr")));

            String statusLabel = exitCode == 0 ? "Accepted" : "Runtime Error";
            return ExecuteResponse.builder()
                    .status(statusLabel)
                    .stdout(stdout)
                    .stderr(stderr)
                    .compilerOutput(compilerOut)
                    .exitCode(exitCode)
                    .executionTimeMs(elapsed)
                    .build();
        } catch (Exception ex) {
            log.warn("Compiler Explorer fallback failed for {}: {}", language, ex.getMessage());
            failures.append("Godbolt: ").append(ex.getMessage()).append("; ");
            return null;
        }
    }

    private ExecuteResponse tryCodapi(String language, String code, long start, StringBuilder failures) {
        String sandbox = CODAPI_SANDBOXES.get(language);
        Map<String, Object> body = new HashMap<>();
        body.put("sandbox", sandbox);
        body.put("command", "run");
        body.put("files", Map.of("", code));

        try {
            String raw = restClient.post()
                    .uri(CODAPI_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            long elapsed = System.currentTimeMillis() - start;
            JsonNode root = objectMapper.readTree(raw);
            boolean ok = root.path("ok").asBoolean(false);
            String stdout = truncate(root.path("stdout").asText(""));
            String stderr = truncate(root.path("stderr").asText(""));

            return ExecuteResponse.builder()
                    .status(ok ? "Accepted" : "Runtime Error")
                    .stdout(stdout)
                    .stderr(stderr)
                    .compilerOutput("")
                    .exitCode(ok ? 0 : 1)
                    .executionTimeMs(elapsed)
                    .build();
        } catch (Exception ex) {
            log.warn("Codapi fallback failed for {}: {}", language, ex.getMessage());
            failures.append("Codapi: ").append(ex.getMessage()).append("; ");
            return null;
        }
    }

    private String joinGodboltLines(JsonNode linesNode) {
        if (linesNode == null || !linesNode.isArray()) return "";
        StringBuilder sb = new StringBuilder();
        for (JsonNode entry : linesNode) {
            if (!sb.isEmpty()) sb.append('\n');
            sb.append(entry.path("text").asText(""));
        }
        return sb.toString().trim();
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
