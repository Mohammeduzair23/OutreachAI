package com.outreachai.service.matching;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Initial heuristic weights (percent). Override with matching.weights.skills=... etc.; must sum to 100. */
@ConfigurationProperties(prefix = "matching.weights")
public record MatchingWeights(
        @DefaultValue("35") int skills,
        @DefaultValue("25") int industry,
        @DefaultValue("15") int education,
        @DefaultValue("15") int experience,
        @DefaultValue("10") int location) {

    public MatchingWeights {
        if (skills + industry + education + experience + location != 100) {
            throw new IllegalArgumentException("matching.weights must sum to 100");
        }
    }
}
