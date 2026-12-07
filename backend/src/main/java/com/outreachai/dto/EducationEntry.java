package com.outreachai.dto;

import jakarta.validation.constraints.Size;

public record EducationEntry(
        @Size(max = 200) String institution,
        @Size(max = 160) String qualification,
        @Size(max = 160) String field,
        @Size(max = 40) String status) {}   // e.g. "Pursuing", "Completed"
