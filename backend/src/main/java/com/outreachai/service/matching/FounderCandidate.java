package com.outreachai.service.matching;

import java.util.List;
import java.util.UUID;

/** One founder joined with their startup: the unit that gets scored. */
public record FounderCandidate(
        UUID founderId, String founderName, String designation, String linkedinUrl,
        UUID startupId, String startupName, String website, String industry, String description,
        String location, String stage, List<String> tags) {}
