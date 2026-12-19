package com.collabcode.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SnapshotSummaryDTO {

    private Long id;
    private String language;
    private String createdBy;
    private String label;
    private Instant createdAt;
}

