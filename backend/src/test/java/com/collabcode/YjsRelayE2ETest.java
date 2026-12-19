package com.collabcode;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.io.File;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@EnabledIfSystemProperty(named = "e2e", matches = "true")
class YjsRelayE2ETest {

    @LocalServerPort
    private int port;

    @Test
    void runsRealNodeYjsClientAgainstJavaServer() throws Exception {
        ProcessBuilder pb = new ProcessBuilder("node", "e2e/yjs-relay.e2e.mjs");
        pb.directory(new File("../frontend"));
        pb.environment().put("E2E_BASE_URL", "http://localhost:" + port);
        pb.inheritIO();

        Process process = pb.start();
        boolean finished = process.waitFor(30, TimeUnit.SECONDS);
        assertTrue(finished, "E2E node script timed out");
        assertEquals(0, process.exitValue(), "E2E node script failed");
    }
}

