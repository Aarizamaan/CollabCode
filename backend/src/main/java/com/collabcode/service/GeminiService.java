package com.collabcode.service;

import com.collabcode.dto.ExecuteResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    private static final Logger log = LoggerFactory.getLogger(GeminiService.class);
    private static final String GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";

    private final String apiKey;
    private final String model;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public GeminiService(ObjectMapper objectMapper,
                         @Value("${app.gemini.api-key:}") String apiKey,
                         @Value("${app.gemini.model:gemini-3.5-flash-lite}") String model) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model != null && !model.isBlank() ? model.trim() : "gemini-3.5-flash-lite";

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(30));
        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public String askAboutCode(String question, String language, String code) {
        ensureConfigured();
        String prompt = """
                You are a concise, senior software engineer helping pair-programmers in CollabCode.
                Language: %s
                Question: %s
                %s
                Provide a clear, practical answer. Keep code snippets minimal and focused.
                """.formatted(
                language != null ? language : "unknown",
                question,
                code != null && !code.isBlank() ? "\nCurrent file:\n```\n" + code + "\n```" : ""
        );
        return generateText(prompt, false);
    }

    public FixProposal proposeFix(String language,
                                  String code,
                                  String stdin,
                                  ExecuteResponse runResult,
                                  String issueDescription) {
        ensureConfigured();
        String prompt = """
                You are an expert debugging agent. Analyze the failing program and output ONLY valid JSON with two keys:
                - "reasoning": short explanation of the root cause and fix
                - "fixedCode": the complete, runnable corrected source file (no markdown fences)

                Language: %s
                User note: %s
                Stdin: %s
                Execution status: %s (exit code %d)
                Compiler output:
                %s
                Stderr:
                %s
                Stdout:
                %s

                Source code:
                %s
                """.formatted(
                language,
                issueDescription != null && !issueDescription.isBlank() ? issueDescription : "(none)",
                stdin != null && !stdin.isBlank() ? stdin : "(empty)",
                runResult.getStatus(),
                runResult.getExitCode(),
                runResult.getCompilerOutput(),
                runResult.getStderr(),
                runResult.getStdout(),
                code
        );

        String raw = generateText(prompt, true);
        try {
            JsonNode node = objectMapper.readTree(stripMarkdownFences(raw));
            String reasoning = node.path("reasoning").asText("Proposed a fix based on compiler/runtime output.");
            String fixedCode = node.path("fixedCode").asText(code);
            return new FixProposal(reasoning, fixedCode);
        } catch (Exception ex) {
            log.warn("Failed to parse Gemini JSON fix proposal: {}", ex.getMessage());
            throw new IllegalStateException("AI returned an invalid fix response. Please retry.");
        }
    }

    protected String generateText(String prompt, boolean jsonMode) {
        String url = GEMINI_BASE_URL + model + ":generateContent";

        Map<String, Object> generationConfig = jsonMode
                ? Map.of("temperature", 0.2, "responseMimeType", "application/json")
                : Map.of("temperature", 0.4);

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", generationConfig
        );

        String response = restClient.post()
                .uri(url)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(String.class);

        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText().isBlank()) {
                throw new IllegalStateException("Gemini returned an empty response");
            }
            return textNode.asText();
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to read Gemini response", ex);
        }
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new IllegalStateException("GEMINI_API_KEY is not configured on the server");
        }
    }

    private String stripMarkdownFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    public record FixProposal(String reasoning, String fixedCode) {
    }
}

