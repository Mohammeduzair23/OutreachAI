package com.outreachai.dto;

import java.time.Instant;
import java.util.UUID;

public record DraftResponse(UUID id, UUID founderId, String founderName, String startupName,
                            String subject, String body, String generationMethod, String status,
                            Instant createdAt, Instant updatedAt) {}
