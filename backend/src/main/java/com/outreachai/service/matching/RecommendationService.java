package com.outreachai.service.matching;

import com.outreachai.dto.ProfileDto;
import com.outreachai.dto.Recommendation;
import com.outreachai.dto.RecommendationPage;
import com.outreachai.service.ProfileService;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class RecommendationService {
    static final int MAX_PAGE_SIZE = 50;

    private static final Comparator<Recommendation> RANKING =
            Comparator.<Recommendation>comparingInt(Recommendation::score).reversed()
                    .thenComparing(Recommendation::startupName)
                    .thenComparing(Recommendation::founderName);   // stable, deterministic order on ties

    private final ProfileService profiles;
    private final CandidateRepository candidates;
    private final MatchScorer scorer;

    public RecommendationService(ProfileService profiles, CandidateRepository candidates, MatchScorer scorer) {
        this.profiles = profiles;
        this.candidates = candidates;
        this.scorer = scorer;
    }

    /**
     * Filters run in SQL; scoring and ranking run in memory over the filtered set, then the page is sliced.
     * Fine for hundreds of founders; see docs/matching.md for the scaling path.
     */
    public RecommendationPage recommend(UUID userId, String industry, String location, String stage,
                                        int minScore, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        int safeMin = Math.min(Math.max(0, minScore), 100);

        ProfileDto profile = profiles.get(userId);
        List<Recommendation> ranked = candidates.find(blankToNull(industry), blankToNull(location), blankToNull(stage))
                .stream()
                .map(c -> toRecommendation(c, scorer.score(profile, c)))
                .filter(r -> r.score() >= safeMin)
                .sorted(RANKING)
                .toList();

        int from = (int) Math.min((long) safePage * safeSize, ranked.size());
        int to = Math.min(from + safeSize, ranked.size());
        return new RecommendationPage(ranked.subList(from, to), safePage, safeSize, ranked.size(),
                MatchScorer.ALGORITHM_VERSION);
    }

    private static Recommendation toRecommendation(FounderCandidate c, MatchScorer.Scored s) {
        return new Recommendation(c.founderId(), c.founderName(), c.designation(), c.linkedinUrl(),
                c.startupId(), c.startupName(), c.website(), c.industry(), c.location(), c.stage(),
                s.total(), s.components(), s.reasons());
    }

    private static String blankToNull(String v) { return v == null || v.isBlank() ? null : v.trim(); }
}
