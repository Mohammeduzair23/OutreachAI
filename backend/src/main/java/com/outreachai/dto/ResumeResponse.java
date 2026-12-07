package com.outreachai.dto;

import java.util.List;
import java.util.UUID;

/** suggestedSkills are only suggestions; the user must confirm them via PUT /api/profile. */
public record ResumeResponse(UUID id, String originalFilename, String extractedText, List<String> suggestedSkills) {}
