package com.plaitcode.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.plaitcode.dto.ExecuteResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CodeExecutionServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void fallsBackToGodboltWhenWandboxReturns403() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CodeExecutionService service = new CodeExecutionService(objectMapper, builder.build());

        server.expect(requestTo("https://wandbox.org/api/compile.json"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatus.FORBIDDEN).body("Cloudflare block"));

        server.expect(requestTo("https://godbolt.org/api/compiler/g141/compile"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(
                        """
                        {
                          "code": 0,
                          "didExecute": true,
                          "stdout": [{"text": "hello world"}],
                          "stderr": [],
                          "buildResult": {"code": 0, "stderr": []}
                        }
                        """,
                        MediaType.APPLICATION_JSON
                ));

        ExecuteResponse response = service.execute("cpp", "int main(){return 0;}", "");
        assertEquals("Accepted", response.getStatus());
        assertEquals(0, response.getExitCode());
        assertEquals("hello world", response.getStdout());
        server.verify();
    }

    @Test
    void mapsGodboltCompilationFailureSeparately() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CodeExecutionService service = new CodeExecutionService(objectMapper, builder.build());

        server.expect(requestTo("https://wandbox.org/api/compile.json"))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));

        server.expect(requestTo("https://godbolt.org/api/compiler/g141/compile"))
                .andRespond(withSuccess(
                        """
                        {
                          "code": -1,
                          "didExecute": false,
                          "stdout": [],
                          "stderr": [],
                          "buildResult": {
                            "code": 1,
                            "stderr": [{"text": "<source>:1:2: error: invalid preprocessing directive #inlcude"}]
                          }
                        }
                        """,
                        MediaType.APPLICATION_JSON
                ));

        ExecuteResponse response = service.execute("cpp", "#inlcude<iostream>", "");
        assertEquals("Compilation Error", response.getStatus());
        assertEquals(1, response.getExitCode());
        assertTrue(response.getCompilerOutput().contains("#inlcude"));
        server.verify();
    }

    @Test
    void fallsBackToCodapiForGoWhenWandboxIsBlocked() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CodeExecutionService service = new CodeExecutionService(objectMapper, builder.build());

        server.expect(requestTo("https://wandbox.org/api/compile.json"))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));

        server.expect(requestTo("https://api.codapi.org/v1/exec"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(
                        """
                        {"id":"go_run_123","ok":true,"duration":510,"stdout":"42","stderr":""}
                        """,
                        MediaType.APPLICATION_JSON
                ));

        ExecuteResponse response = service.execute("go", "package main", "");
        assertEquals("Accepted", response.getStatus());
        assertEquals("42", response.getStdout());
        server.verify();
    }

    @Test
    void rejectsEditorOnlyLanguages() {
        CodeExecutionService service = new CodeExecutionService(objectMapper);
        assertThrows(IllegalArgumentException.class, () -> service.execute("markdown", "# Hi", ""));
    }
}
