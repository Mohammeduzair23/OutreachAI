package com.outreachai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.outreachai.dto.EducationEntry;
import com.outreachai.dto.ExperienceEntry;
import com.outreachai.dto.ProfileDto;
import com.outreachai.service.matching.FounderCandidate;
import com.outreachai.service.matching.MatchScorer;
import com.outreachai.service.matching.MatchingWeights;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class MatchScorerTest {
    private final MatchScorer scorer = new MatchScorer(new MatchingWeights(35, 25, 15, 15, 10));

    private static FounderCandidate startup(String industry, String desc, String location, String... tags) {
        return new FounderCandidate(UUID.randomUUID(), "Founder", "CEO", null, UUID.randomUUID(),
                "Acme", null, industry, desc, location, "UNKNOWN", List.of(tags));
    }

    private static ProfileDto profile(List<String> skills, List<String> interests, List<String> locations) {
        return new ProfileDto(List.of(), skills, List.of(), interests, locations);
    }

    private static ProfileDto withEducation(String qualification, String field) {
        return new ProfileDto(List.of(new EducationEntry("Uni", qualification, field, "Pursuing")),
                List.of(), List.of(), List.of(), List.of());
    }

    @Test
    void skills_matchTagsAndDescriptionWords_notSubstrings() {
        var tags = scorer.score(profile(List.of("Java", "Spring Boot", "React"), List.of(), List.of()),
                startup("Fintech", "Payments", "Bengaluru", "java", "spring-boot", "backend"));
        assertThat(tags.components().skills()).isEqualTo(67);
        assertThat(tags.reasons().get(0)).contains("Java", "Spring Boot");

        assertThat(scorer.score(profile(List.of("Java"), List.of(), List.of()),
                startup("X", "Built with JavaScript", "Pune")).components().skills()).isZero();
        assertThat(scorer.score(profile(List.of("GraphQL"), List.of(), List.of()),
                startup("X", "instant GraphQL APIs", "Pune")).components().skills()).isEqualTo(33);
        assertThat(scorer.score(profile(List.of("C++"), List.of(), List.of()),
                startup("X", "", "Pune", "c#")).components().skills()).isZero();
    }

    @Test
    void interests_matchOnSignificantWords() {
        assertThat(scorer.score(profile(List.of(), List.of("Backend Engineering"), List.of()),
                startup("Fintech", "", "Pune", "backend")).components().industry()).isEqualTo(50);
        assertThat(scorer.score(profile(List.of(), List.of("Software Development"), List.of()),
                startup("Developer Tools", "", "Pune", "developer-tools")).components().industry()).isZero();
        assertThat(scorer.score(profile(List.of(), List.of("AI", "Payments"), List.of()),
                startup("X", "", "Pune", "ai", "payments")).components().industry()).isEqualTo(100);
    }

    @Test
    void education_specificOverlapBeatsGenericTechnicalDegree() {
        assertThat(scorer.score(withEducation("Bachelor of Engineering", "Information Science and Engineering"),
                startup("Fintech", "", "Pune")).components().education()).isEqualTo(50);
        assertThat(scorer.score(withEducation("Bachelor of Engineering", "Artificial Intelligence"),
                startup("Artificial Intelligence", "", "Pune")).components().education()).isEqualTo(100);
        assertThat(scorer.score(withEducation("Bachelor of Arts", "History"),
                startup("Fintech", "", "Pune")).components().education()).isZero();
    }

    @Test
    void experience_usesRoleAndDescriptionWords() {
        var p = new ProfileDto(List.of(), List.of(),
                List.of(new ExperienceEntry("Acme", "Backend Intern", "2 months", "Built REST APIs and payments flows")),
                List.of(), List.of());
        assertThat(scorer.score(p, startup("Fintech", "", "Pune", "backend", "apis", "payments"))
                .components().experience()).isEqualTo(100);
        assertThat(scorer.score(p, startup("Fintech", "", "Pune", "backend")).components().experience()).isEqualTo(33);
    }

    @Test
    void location_handlesAliasesMultiCityAndIndia() {
        assertThat(scorer.score(profile(List.of(), List.of(), List.of("Bangalore")),
                startup("X", "", "Bengaluru")).components().location()).isEqualTo(100);
        assertThat(scorer.score(profile(List.of(), List.of(), List.of("Bengaluru")),
                startup("X", "", "Bengaluru / San Francisco")).components().location()).isEqualTo(100);
        assertThat(scorer.score(profile(List.of(), List.of(), List.of("Delhi")),
                startup("X", "", "Bengaluru")).components().location()).isZero();
        assertThat(scorer.score(profile(List.of(), List.of(), List.of("India")),
                startup("X", "", "Mumbai")).components().location()).isEqualTo(100);
        assertThat(scorer.score(profile(List.of(), List.of(), List.of("Bengaluru")),
                startup("X", "", "UNKNOWN")).components().location()).isZero();
    }

    @Test
    void emptyProfile_scoresZeroWithNoReasons() {
        var result = scorer.score(new ProfileDto(null, null, null, null, null), startup("Fintech", "x", "Pune", "java"));
        assertThat(result.total()).isZero();
        assertThat(result.reasons()).isEmpty();
    }

    @Test
    void total_isWeightedSum_andDeterministic() {
        var full = new ProfileDto(
                List.of(new EducationEntry("U", "B.Tech", "Artificial Intelligence", "Pursuing")),
                List.of("Java", "Spring Boot", "React"),
                List.of(new ExperienceEntry("Acme", "Backend Engineer", "1y", "Built APIs in react")),
                List.of("AI", "Backend"), List.of("Bangalore"));
        var perfect = scorer.score(full, startup("Artificial Intelligence", "d", "Bengaluru",
                "java", "spring-boot", "react", "ai", "backend", "apis"));
        assertThat(perfect.total()).isEqualTo(100);
        assertThat(perfect.reasons()).hasSize(5);

        var p = profile(List.of("Java"), List.of("AI"), List.of("India"));
        var c = startup("Artificial Intelligence", "", "Mumbai", "java", "ai");
        assertThat(scorer.score(p, c)).isEqualTo(scorer.score(p, c));
        assertThat(scorer.score(p, c).total()).isEqualTo(34);   // (35*33 + 25*50 + 10*100) / 100 = 34.05
    }

    @Test
    void weights_mustSumTo100() {
        assertThrows(IllegalArgumentException.class, () -> new MatchingWeights(50, 50, 10, 10, 10));
    }
}
