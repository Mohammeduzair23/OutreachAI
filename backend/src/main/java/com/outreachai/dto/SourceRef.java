package com.outreachai.dto;

import java.time.Instant;

/** Provenance for one fact. factType is null for startup sources. */
public record SourceRef(String url, String name, String factType, Instant accessedAt) {}
