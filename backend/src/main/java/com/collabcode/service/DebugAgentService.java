package com.collabcode.service;

import com.collabcode.dto.DebugJobResponse;
import com.collabcode.dto.DebugRequest;
import com.collabcode.dto.DebugResponse;
import com.collabcode.dto.ExecuteResponse;
import com.collabcode.exception.ForbiddenException;
import com.collabcode.exception.ResourceNotFoundException;
import jakarta.annotation.PreDestroy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class DebugAgentService {

    private static final int MAX_ATTEMPTS = 3;

    private final CodeExecutionService executionService;
    private final GeminiService geminiService;
    private final Map<String, JobEntry> jobs = new ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    public DebugAgentService(CodeExecutionService executionService, GeminiService geminiService) {
        this.executionService = executionService;
        this.geminiService = geminiService;
    }

    public DebugJobResponse startDebugJob(DebugRequest request, String ownerUsername) {
        if (!executionService.isRunnable(request.getLanguage())) {
            throw new IllegalArgumentException(
                    "Language '" + request.getLanguage() + "' cannot be executed by the debug agent.");
        }

        String jobId = UUID.randomUUID().toString();
        jobs.put(jobId, new JobEntry(ownerUsername, "RUNNING", null, null, Instant.now()));

        executor.submit(() -> {
            try {
                DebugResponse result = debug(request);
                jobs.put(jobId, new JobEntry(ownerUsername, "COMPLETED", result, null, Instant.now()));
            } catch (Exception ex) {
                String msg = ex.getMessage() != null ? ex.getMessage() : "Debug agent failed";
                jobs.put(jobId, new JobEntry(ownerUsername, "FAILED", null, msg, Instant.now()));
            }
        });

        return DebugJobResponse.builder()
                .jobId(jobId)
                .status("RUNNING")
                .build();
    }

    public DebugJobResponse getDebugJob(String jobId, String username) {
        JobEntry entry = jobs.get(jobId);
        if (entry == null) {
            throw new ResourceNotFoundException("Debug job not found");
        }
        if (!entry.ownerUsername().equals(username)) {
            throw new ForbiddenException("You do not have access to this debug job");
        }
        return DebugJobResponse.builder()
                .jobId(jobId)
                .status(entry.status())
                .result(entry.result())
                .error(entry.error())
                .build();
    }

    public DebugResponse debug(DebugRequest request) {
        if (!executionService.isRunnable(request.getLanguage())) {
            throw new IllegalArgumentException(
                    "Language '" + request.getLanguage() + "' cannot be executed by the debug agent.");
        }

        ExecuteResponse initialRun = executionService.execute(
                request.getLanguage(), request.getCode(), request.getStdin());

        boolean hasIssueNote = request.getIssueDescription() != null
                && !request.getIssueDescription().isBlank();

        if (initialRun.getExitCode() == 0 && !hasIssueNote) {
            return DebugResponse.builder()
                    .verified(true)
                    .attempts(0)
                    .reasoning("Code already runs cleanly (exit code 0). Provide an issue description if you still want logical fixes.")
                    .fixedCode(request.getCode())
                    .initialRun(initialRun)
                    .verifiedRun(initialRun)
                    .build();
        }

        String candidateCode = request.getCode();
        ExecuteResponse lastRun = initialRun;
        String lastReasoning = "";

        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            GeminiService.FixProposal proposal = geminiService.proposeFix(
                    request.getLanguage(),
                    candidateCode,
                    request.getStdin(),
                    lastRun,
                    request.getIssueDescription()
            );
            lastReasoning = proposal.reasoning();
            candidateCode = proposal.fixedCode();

            ExecuteResponse verifyRun = executionService.execute(
                    request.getLanguage(), candidateCode, request.getStdin());
            lastRun = verifyRun;

            if (verifyRun.getExitCode() == 0) {
                return DebugResponse.builder()
                        .verified(true)
                        .attempts(attempt)
                        .reasoning(lastReasoning)
                        .fixedCode(candidateCode)
                        .initialRun(initialRun)
                        .verifiedRun(verifyRun)
                        .build();
            }
        }

        return DebugResponse.builder()
                .verified(false)
                .attempts(MAX_ATTEMPTS)
                .reasoning(lastReasoning)
                .fixedCode(candidateCode)
                .initialRun(initialRun)
                .verifiedRun(lastRun)
                .build();
    }

    @Scheduled(fixedDelay = 300_000)
    public void pruneExpiredJobs() {
        Instant cutoff = Instant.now().minusSeconds(900);
        jobs.entrySet().removeIf(e -> !"RUNNING".equals(e.getValue().status())
                && e.getValue().updatedAt().isBefore(cutoff));
    }

    @PreDestroy
    public void shutdownExecutor() {
        executor.shutdownNow();
    }

    private record JobEntry(
            String ownerUsername,
            String status,
            DebugResponse result,
            String error,
            Instant updatedAt) {
    }
}
