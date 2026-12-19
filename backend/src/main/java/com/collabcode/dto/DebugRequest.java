package com.collabcode.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DebugRequest {

    @NotBlank(message = "Room code is required")
    private String roomCode;

    @NotBlank(message = "Language is required")
    private String language;

    @NotBlank(message = "Code is required")
    @Size(max = 200_000, message = "Code exceeds maximum size")
    private String code;

    @Size(max = 20_000, message = "Stdin exceeds maximum size")
    private String stdin = "";

    @Size(max = 2000, message = "Issue description is too long")
    private String issueDescription = "";
}
