package com.collabcode.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExecuteResponse {

    private String status;
    private String stdout;
    private String stderr;
    private String compilerOutput;
    private int exitCode;
    private long executionTimeMs;
}

