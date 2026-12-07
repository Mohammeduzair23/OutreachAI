package com.outreachai;

import static org.assertj.core.api.Assertions.assertThat;

import com.outreachai.dto.EducationEntry;
import com.outreachai.dto.ExperienceEntry;
import com.outreachai.dto.ProfileDto;
import com.outreachai.service.draft.EmailTemplate;
import com.outreachai.service.matching.FounderCandidate;
import com.outreachai.service.matching.MatchScorer;
import com.outreachai.service.matching.MatchingWeights;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EmailTemplateTest {
    private final MatchScorer scorer = new MatchScorer(new MatchingWeights(35, 25, 15, 15, 10));

    private static FounderCandidate candidate(String industry, String... tags) {
        return new FounderCandidate(UUID.randomUUID(), "Harshil Mathur", "CEO", null, UUID.randomUUID(),
                "Razorpay", null, industry, "desc", "Bengaluru", "UNKNOWN", List.of(tags));
    }

    private EmailTemplate.Email build(String name, ProfileDto p, FounderCandidate c) {
        return EmailTemplate.build(name, p, c, scorer.score(p, c));
    }

    @Test
    void usesOnlyConfirmedAndMatchedFacts() {
        var profile = new ProfileDto(
                List.of(new EducationEntry("PDA College", "Bachelor of Engineering", "Information Science and Engineering", "Pursuing")),
                List.of("Java", "Payments"),
                List.of(new ExperienceEntry("CodeAlpha", "Java Programming Intern", "5 months", "x")),
                List.of("Backend Engineering", "AI"), List.of("India"));
        var mail = build("Mohammed Uzair", profile, candidate("Fintech", "fintech", "payments", "backend"));

        assertThat(mail.subject()).isEqualTo("Reaching out about Razorpay (Payments)");
        assertThat(mail.body())
                .startsWith("Hi Harshil,")
                .contains("I'm Mohammed Uzair, currently studying Information Science and Engineering (Bachelor of Engineering) at PDA College")
                .contains("I have worked as Java Programming Intern at CodeAlpha.")
                .contains("My skills in Payments line up with Razorpay's focus.")
                .contains("especially interested in Backend Engineering")
                .doesNotContain("AI")            // listed interest that did not match: never claimed
                .doesNotContain("skills in Java")
                .doesNotContainIgnoringCase("hiring")
                .doesNotContainIgnoringCase("mutual");
    }

    @Test
    void sparseProfile_stillProducesAnHonestEmail() {
        var empty = new ProfileDto(null, null, null, null, null);
        var mail = build("Asha", empty, candidate("UNKNOWN", "x"));
        assertThat(mail.subject()).isEqualTo("Reaching out about Razorpay");
        assertThat(mail.body()).contains("I'm Asha.").doesNotContain("UNKNOWN").doesNotContain("skills")
                .endsWith("Thanks for your time,\nAsha");
    }

    @Test
    void unmatchedSkills_areListedPlainly_capped() {
        var p = new ProfileDto(List.of(), List.of("Go", "Rust", "C", "Lua", "Zig"), List.of(), List.of(), List.of());
        assertThat(build("Asha", p, candidate("Fintech", "x")).body())
                .contains("I mainly work with Go, Rust, C and Lua.").doesNotContain("Zig");
    }
}
