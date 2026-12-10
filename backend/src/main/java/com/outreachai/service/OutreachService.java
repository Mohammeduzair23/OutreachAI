package com.outreachai.service;

import com.outreachai.dto.OutreachEventRequest;
import com.outreachai.dto.OutreachRow;
import com.outreachai.entity.GeneratedEmail;
import com.outreachai.entity.OutreachEvent;
import com.outreachai.exception.ApiException;
import com.outreachai.repository.GeneratedEmailRepository;
import com.outreachai.repository.OutreachEventRepository;
import com.outreachai.service.matching.CandidateRepository;
import lombok.extern.slf4j.Slf4j;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
public class OutreachService {
    private final OutreachEventRepository events;
    private final GeneratedEmailRepository emails;
    private final CandidateRepository candidates;
    private final JdbcTemplate jdbc;

    public OutreachService(OutreachEventRepository events, GeneratedEmailRepository emails,
                           CandidateRepository candidates, JdbcTemplate jdbc) {
        this.events = events;
        this.emails = emails;
        this.candidates = candidates;
        this.jdbc = jdbc;
    }

    /** Records a status the user set by hand (CONTACTED / REPLIED / ARCHIVED). Nothing is sent to anyone. */
    @Transactional
    public void record(UUID userId, OutreachEventRequest r) {
        if (candidates.findById(r.founderId()).isEmpty()) throw ApiException.notFound("Founder not found");
        if (r.generatedEmailId() != null) {
            GeneratedEmail draft = emails.findByIdAndUserId(r.generatedEmailId(), userId)
                    .orElseThrow(() -> ApiException.notFound("Draft not found"));
            if (!draft.getFounderId().equals(r.founderId())) {
                throw ApiException.badRequest("That draft is for a different founder");
            }
        }
        String notes = r.notes() == null || r.notes().isBlank() ? null : r.notes().trim();
        events.save(new OutreachEvent(userId, r.founderId(), r.generatedEmailId(), r.eventType().name(), notes));
        log.info("Outreach status recorded: user={}, founder={}, status={}", userId, r.founderId(), r.eventType());
    }

    /** One row per founder with the latest status, newest activity first. */
    @Transactional(readOnly = true)
    public List<OutreachRow> list(UUID userId) {
        return jdbc.query("""
                SELECT * FROM (
                  SELECT DISTINCT ON (e.founder_id)
                         e.founder_id, f.name AS founder_name, s.name AS startup_name,
                         e.event_type AS status, e.notes, e.occurred_at, e.generated_email_id
                  FROM outreach_events e
                  JOIN founders f ON f.id = e.founder_id
                  JOIN startups s ON s.id = f.startup_id
                  WHERE e.user_id = ?
                  ORDER BY e.founder_id, e.occurred_at DESC
                ) latest ORDER BY occurred_at DESC""",
                (rs, i) -> new OutreachRow(rs.getObject("founder_id", UUID.class), rs.getString("founder_name"),
                        rs.getString("startup_name"), rs.getString("status"), rs.getString("notes"),
                        rs.getTimestamp("occurred_at").toInstant(), rs.getObject("generated_email_id", UUID.class)),
                userId);
    }
}
