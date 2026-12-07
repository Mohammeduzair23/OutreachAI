package com.outreachai.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record DraftCreateRequest(@NotNull UUID founderId) {}
