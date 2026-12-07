package com.outreachai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DraftUpdateRequest(
        @NotBlank @Size(max = 300) String subject,
        @NotBlank @Size(max = 5000) String body) {}
