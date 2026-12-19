package com.collabcode.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AskAiRequest {

    @NotBlank(message = "Room code is required")
    private String roomCode;

    @NotBlank(message = "Question is required")
    @Size(max = 4000, message = "Question is too long")
    private String question;

    @Size(max = 200_000, message = "Code exceeds maximum size")
    private String code;

    private String language;
}
