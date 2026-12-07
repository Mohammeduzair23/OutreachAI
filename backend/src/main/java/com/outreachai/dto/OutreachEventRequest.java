package com.outreachai.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** CONTACTED is a manual record only: this app never emails founders. */
public record OutreachEventRequest(
        @NotNull UUID founderId,
        @NotNull ManualEventType eventType,
        UUID generatedEmailId,
        @Size(max = 2000) String notes) {}
