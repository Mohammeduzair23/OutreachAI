package com.outreachai.controller;

import com.outreachai.dto.FounderDetail;
import com.outreachai.dto.RecommendationPage;
import com.outreachai.service.FounderService;
import com.outreachai.service.matching.RecommendationService;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/founders")
public class FounderController {
    private final RecommendationService recommendations;
    private final FounderService founders;

    public FounderController(RecommendationService recommendations, FounderService founders) {
        this.recommendations = recommendations;
        this.founders = founders;
    }

    @GetMapping("/{id}")
    public FounderDetail detail(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return founders.detail(userId, id);
    }

    /** Out-of-range page/size/minScore are clamped (size max 50), not rejected. */
    @GetMapping("/recommendations")
    public RecommendationPage recommendations(
            @AuthenticationPrincipal UUID userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "0") int minScore,
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String stage) {
        return recommendations.recommend(userId, industry, location, stage, minScore, page, size);
    }
}
