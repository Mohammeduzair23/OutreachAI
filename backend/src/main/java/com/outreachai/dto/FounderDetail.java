package com.outreachai.dto;

import java.util.List;
import java.util.UUID;

/** Everything shown on the founder profile. There is deliberately no email field. */
public record FounderDetail(
        UUID founderId, String name, String designation, String linkedinUrl, String emailStatus,
        StartupInfo startup, List<SourceRef> founderSources,
        int score, ComponentScores components, List<String> reasons) {

    public record StartupInfo(UUID id, String name, String website, String industry, String description,
                              String location, String stage, List<String> tags, List<SourceRef> sources) {}
}
