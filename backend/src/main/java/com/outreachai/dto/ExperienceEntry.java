package com.outreachai.dto;

import jakarta.validation.constraints.Size;

public record ExperienceEntry(
        @Size(max = 200) String company,
        @Size(max = 160) String role,
        @Size(max = 80) String duration,
        @Size(max = 1000) String description) {}
