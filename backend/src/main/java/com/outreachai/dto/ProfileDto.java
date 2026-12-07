package com.outreachai.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Confirmed profile facts. Null lists are treated as empty; blank/duplicate strings are dropped on save. */
public record ProfileDto(
        @Size(max = 20) List<@Valid EducationEntry> education,
        @Size(max = 50) List<@Size(max = 60) String> skills,
        @Size(max = 20) List<@Valid ExperienceEntry> experience,
        @Size(max = 30) List<@Size(max = 60) String> interests,
        @Size(max = 10) List<@Size(max = 80) String> preferredLocations) {}
