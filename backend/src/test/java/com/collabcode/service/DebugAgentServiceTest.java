package com.collabcode.service;

import com.collabcode.dto.DebugJobResponse;
import com.collabcode.dto.DebugRequest;
import com.collabcode.dto.DebugResponse;
import com.collabcode.dto.ExecuteResponse;
import com.collabcode.exception.ForbiddenException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class DebugAgentServiceTest {

    @Test
    void shortCircuitsWhenCodeAlreadyPassesWithoutIssueNote() {
        StubExecutionService exec = new StubExecutionService();
        exec.enqueue(ExecuteResponse.builder().status("Accepted").exitCode(0).stdout("1\n").build());

        AtomicInteger geminiCalls = new AtomicInteger();
        GeminiService gemini = new GeminiService(new ObjectMapper(), "test-key", "gemini-2.5-flash") {
            @Override
            public FixProposal proposeFix(String language, String code, String stdin, ExecuteResponse runResult, String issueDescription) {
                geminiCalls.incrementAndGet();
                return new FixProposal("unused", code);
            }
        };

        DebugAgentService service = new DebugAgentService(exec, gemini);
        DebugResponse res = service.debug(new DebugRequest("ROOM1234", "python", "print(1)", "", ""));

        assertTrue(res.isVerified());
        assertEquals(0, res.getAttempts());
        assertEquals(0, geminiCalls.get());
    }

    @Test
    void iteratesAndVerifiesFix() {
        StubExecutionService exec = new StubExecutionService();
        exec.enqueue(ExecuteResponse.builder().status("Compilation Error").exitCode(1).compilerOutput("missing ;").build());
        exec.enqueue(ExecuteResponse.builder().status("Accepted").exitCode(0).stdout("ok").build());

        GeminiService gemini = new GeminiService(new ObjectMapper(), "test-key", "gemini-2.5-flash") {
            @Override
            public FixProposal proposeFix(String language, String code, String stdin, ExecuteResponse runResult, String issueDescription) {
                return new FixProposal("Added semicolon", "good");
            }
        };

        DebugAgentService service = new DebugAgentService(exec, gemini);
        DebugResponse res = service.debug(new DebugRequest("ROOM1234", "cpp", "bad", "", ""));

        assertTrue(res.isVerified());
        assertEquals(1, res.getAttempts());
        assertEquals("good", res.getFixedCode());
        assertEquals("Added semicolon", res.getReasoning());
    }

    @Test
    void capsRetriesAtThreeAndReportsUnverified() {
        StubExecutionService exec = new StubExecutionService();
        ExecuteResponse fail = ExecuteResponse.builder().status("Runtime Error").exitCode(1).stderr("NPE").build();
        exec.enqueue(fail);
        exec.enqueue(fail);
        exec.enqueue(fail);
        exec.enqueue(fail);

        AtomicInteger geminiCalls = new AtomicInteger();
        GeminiService gemini = new GeminiService(new ObjectMapper(), "test-key", "gemini-2.5-flash") {
            @Override
            public FixProposal proposeFix(String language, String code, String stdin, ExecuteResponse runResult, String issueDescription) {
                geminiCalls.incrementAndGet();
                return new FixProposal("Tried fix", "stillBad");
            }
        };

        DebugAgentService service = new DebugAgentService(exec, gemini);
        DebugResponse res = service.debug(new DebugRequest("ROOM1234", "java", "broken", "", ""));

        assertFalse(res.isVerified());
        assertEquals(3, res.getAttempts());
        assertEquals(3, geminiCalls.get());
    }

    @Test
    void asyncJobEnforcesOwnerAccess() throws Exception {
        StubExecutionService exec = new StubExecutionService();
        exec.enqueue(ExecuteResponse.builder().status("Accepted").exitCode(0).stdout("ok").build());
        GeminiService gemini = new GeminiService(new ObjectMapper(), "test-key", "gemini-2.5-flash");
        DebugAgentService service = new DebugAgentService(exec, gemini);

        DebugJobResponse started = service.startDebugJob(
                new DebugRequest("ROOM1234", "python", "print(1)", "", ""), "alice");
        assertThrows(ForbiddenException.class, () -> service.getDebugJob(started.getJobId(), "bob"));

        Thread.sleep(100);
        DebugJobResponse completed = service.getDebugJob(started.getJobId(), "alice");
        assertEquals("COMPLETED", completed.getStatus());
        assertTrue(completed.getResult().isVerified());
        service.shutdownExecutor();
    }

    @Test
    void rejectsNonRunnableLanguage() {
        StubExecutionService exec = new StubExecutionService();
        GeminiService gemini = new GeminiService(new ObjectMapper(), "test-key", "gemini-2.5-flash");
        DebugAgentService service = new DebugAgentService(exec, gemini);

        assertThrows(IllegalArgumentException.class,
                () -> service.debug(new DebugRequest("ROOM1234", "markdown", "# hi", "", "")));
    }

    private static class StubExecutionService extends CodeExecutionService {
        private final Deque<ExecuteResponse> queue = new ArrayDeque<>();

        StubExecutionService() {
            super(new ObjectMapper());
        }

        void enqueue(ExecuteResponse response) {
            queue.addLast(response);
        }

        @Override
        public ExecuteResponse execute(String language, String code, String stdin) {
            return queue.removeFirst();
        }
    }
}
