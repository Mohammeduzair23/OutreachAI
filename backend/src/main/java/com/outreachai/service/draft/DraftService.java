package com.outreachai.service.draft;

import com.outreachai.dto.DraftResponse;
import com.outreachai.dto.DraftSummary;
import com.outreachai.dto.DraftUpdateRequest;
import com.outreachai.dto.ProfileDto;
import com.outreachai.entity.GeneratedEmail;
import com.outreachai.entity.OutreachEvent;
import com.outreachai.entity.User;
import com.outreachai.exception.ApiException;
import com.outreachai.repository.GeneratedEmailRepository;
import com.outreachai.repository.OutreachEventRepository;
import com.outreachai.repository.UserRepository;
import com.outreachai.service.ProfileService;
import com.outreachai.service.matching.CandidateRepository;
import com.outreachai.service.matching.FounderCandidate;
import com.outreachai.service.matching.MatchScorer;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class DraftService {
    private static final Logger log = LoggerFactory.getLogger(DraftService.class);
    private final GeneratedEmailRepository emails;
    private final OutreachEventRepository events;
    private final UserRepository users;
    private final ProfileService profiles;
    private final CandidateRepository candidates;
    private final MatchScorer scorer;
    private final TestEmailService testEmail;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public DraftService(GeneratedEmailRepository emails, OutreachEventRepository events, UserRepository users,
                        ProfileService profiles, CandidateRepository candidates, MatchScorer scorer,
                        TestEmailService testEmail, JdbcTemplate jdbc, TransactionTemplate tx) {
        this.emails = emails;
        this.events = events;
        this.users = users;
        this.profiles = profiles;
        this.candidates = candidates;
        this.scorer = scorer;
        this.testEmail = testEmail;
        this.jdbc = jdbc;
        this.tx = tx;
    }

    @Transactional
    public DraftResponse create(UUID userId, UUID founderId) {
        FounderCandidate c = founder(founderId);
        User user = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account not found"));
        ProfileDto profile = profiles.get(userId);
        EmailTemplate.Email mail = EmailTemplate.build(user.getName(), profile, c, scorer.score(profile, c));

        GeneratedEmail draft = emails.save(new GeneratedEmail(userId, founderId, mail.subject(), mail.body(), "TEMPLATE"));
        events.save(new OutreachEvent(userId, founderId, draft.getId(), "DRAFTED", null));
        log.info("Draft created: id={}, user={}, founder={}", draft.getId(), userId, founderId);
        return toResponse(draft, c);
    }

    @Transactional(readOnly = true)
    public List<DraftSummary> list(UUID userId) {
        return jdbc.query("""
                SELECT d.id, d.founder_id, f.name AS founder_name, s.name AS startup_name,
                       d.subject, d.status, d.updated_at
                FROM generated_emails d
                JOIN founders f ON f.id = d.founder_id
                JOIN startups s ON s.id = f.startup_id
                WHERE d.user_id = ? ORDER BY d.created_at DESC""",
                (rs, i) -> new DraftSummary(rs.getObject("id", UUID.class), rs.getObject("founder_id", UUID.class),
                        rs.getString("founder_name"), rs.getString("startup_name"), rs.getString("subject"),
                        rs.getString("status"), rs.getTimestamp("updated_at").toInstant()),
                userId);
    }

    @Transactional(readOnly = true)
    public DraftResponse get(UUID userId, UUID draftId) {
        GeneratedEmail d = owned(userId, draftId);
        return toResponse(d, founder(d.getFounderId()));
    }

    @Transactional
    public DraftResponse update(UUID userId, UUID draftId, DraftUpdateRequest r) {
        GeneratedEmail d = owned(userId, draftId);
        d.setSubject(r.subject().trim());
        d.setBody(r.body().trim());
        return toResponse(emails.save(d), founder(d.getFounderId()));
    }

    /**
     * Sends to the account's own email only (the recipient never comes from the request).
     * The SMTP call happens outside any DB transaction; the draft is untouched if sending fails.
     */
    public DraftResponse testSend(UUID userId, UUID draftId, boolean reviewed) {
        if (!reviewed) throw ApiException.badRequest("Please review the email and confirm before sending a test");
        GeneratedEmail draft = owned(userId, draftId);
        FounderCandidate c = founder(draft.getFounderId());
        User user = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account not found"));

        String banner = "This is a TEST of your OutreachAI draft for " + c.founderName() + " (" + c.startupName()
                + "). It was NOT sent to them.\n\n---\n\n";
        testEmail.send(user.getEmail(), "[TEST] " + draft.getSubject(), banner + draft.getBody());

        log.info("Test email sent to account owner: draft={}, user={}", draftId, userId);
        return tx.execute(status -> {
            GeneratedEmail fresh = owned(userId, draftId);
            fresh.setStatus("TEST_SENT");
            events.save(new OutreachEvent(userId, fresh.getFounderId(), fresh.getId(), "TEST_SENT", null));
            return toResponse(emails.save(fresh), c);
        });
    }

    private GeneratedEmail owned(UUID userId, UUID draftId) {
        return emails.findByIdAndUserId(draftId, userId).orElseThrow(() -> ApiException.notFound("Draft not found"));
    }

    private FounderCandidate founder(UUID founderId) {
        return candidates.findById(founderId).orElseThrow(() -> ApiException.notFound("Founder not found"));
    }

    private static DraftResponse toResponse(GeneratedEmail d, FounderCandidate c) {
        return new DraftResponse(d.getId(), d.getFounderId(), c.founderName(), c.startupName(), d.getSubject(),
                d.getBody(), d.getGenerationMethod(), d.getStatus(), d.getCreatedAt(), d.getUpdatedAt());
    }
}
