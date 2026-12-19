package com.collabcode.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DebugResponse {

    private boolean verified;
    private int attempts;
    private String reasoning;
    private String fixedCode;
    private ExecuteResponse initialRun;
    private ExecuteResponse verifiedRun;
}

