package com.outreachai.service;

import com.outreachai.dto.FounderDetail;
import com.outreachai.dto.SourceRef;
import com.outreachai.exception.ApiException;
import com.outreachai.service.matching.CandidateRepository;
import com.outreachai.service.matching.FounderCandidate;
import com.outreachai.service.matching.MatchScorer;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FounderService {
    private final CandidateRepository candidates;
    private final ProfileService profiles;
    private final MatchScorer scorer;
    private final JdbcTemplate jdbc;

    public FounderService(CandidateRepository candidates, ProfileService profiles, MatchScorer scorer, JdbcTemplate jdbc) {
        this.candidates = candidates;
        this.profiles = profiles;
        this.scorer = scorer;
        this.jdbc = jdbc;
    }

    @Transactional
    public FounderDetail detail(UUID userId, UUID founderId) {
        FounderCandidate c = candidates.findById(founderId).orElseThrow(() -> ApiException.notFound("Founder not found"));
        MatchScorer.Scored match = scorer.score(profiles.get(userId), c);

        String emailStatus = jdbc.queryForObject("SELECT email_status FROM founders WHERE id = ?", String.class, founderId);
        List<SourceRef> startupSources = jdbc.query("""
                SELECT source_url, source_name, CAST(NULL AS text) AS fact_type, accessed_at
                FROM startup_sources WHERE startup_id = ? ORDER BY accessed_at, source_url""",
                (rs, i) -> source(rs), c.startupId());
        List<SourceRef> founderSources = jdbc.query("""
                SELECT source_url, source_name, fact_type, accessed_at
                FROM founder_sources WHERE founder_id = ? ORDER BY fact_type, source_url""",
                (rs, i) -> source(rs), founderId);

        return new FounderDetail(c.founderId(), c.founderName(), c.designation(), c.linkedinUrl(), emailStatus,
                new FounderDetail.StartupInfo(c.startupId(), c.startupName(), c.website(), c.industry(),
                        c.description(), c.location(), c.stage(), c.tags(), startupSources),
                founderSources, match.total(), match.components(), match.reasons());
    }

    private static SourceRef source(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new SourceRef(rs.getString("source_url"), rs.getString("source_name"), rs.getString("fact_type"),
                rs.getTimestamp("accessed_at").toInstant());
    }
}
