package com.outreachai.dto;

import java.util.List;
import java.util.UUID;

public record Recommendation(
        UUID founderId, String founderName, String designation, String linkedinUrl,
        UUID startupId, String startupName, String website, String industry, String location, String stage,
        int score, ComponentScores components, List<String> reasons) {}
