package com.outreachai.dto;

import java.time.Instant;
import java.util.UUID;

/** Latest status per founder: the tracker view. */
public record OutreachRow(UUID founderId, String founderName, String startupName,
                          String status, String notes, Instant lastEventAt, UUID draftId) {}
