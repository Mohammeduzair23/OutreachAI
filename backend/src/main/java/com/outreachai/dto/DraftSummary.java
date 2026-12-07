package com.outreachai.dto;

import java.time.Instant;
import java.util.UUID;

public record DraftSummary(UUID id, UUID founderId, String founderName, String startupName,
                           String subject, String status, Instant updatedAt) {}
