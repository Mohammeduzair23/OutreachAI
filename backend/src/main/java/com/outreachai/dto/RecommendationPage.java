package com.outreachai.dto;

import java.util.List;

public record RecommendationPage(List<Recommendation> items, int page, int size, long total, String algorithmVersion) {}
