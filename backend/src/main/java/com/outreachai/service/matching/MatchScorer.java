package com.outreachai.service.matching;

import com.outreachai.dto.ComponentScores;
import com.outreachai.dto.EducationEntry;
import com.outreachai.dto.ExperienceEntry;
import com.outreachai.dto.ProfileDto;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Deterministic, explainable scoring (no LLM). Every component is 0-100; total = weighted sum.
 *
 * <ul>
 *   <li>skills: user skills found in the startup's tags or description. 3+ matches = 100.</li>
 *   <li>industry: user interests sharing a significant word with the startup's industry/tags. 2+ = 100.</li>
 *   <li>education: field shares a word with the startup's topics = 100; any technical degree = 50; else 0.</li>
 *   <li>experience: words in the user's past roles/descriptions that appear in the startup's topics. 3+ = 100.</li>
 *   <li>location: a preferred location equals the startup's location (or "India": the dataset is India-only).</li>
 * </ul>
 * An empty profile section scores 0, so a total only reflects what the user has actually told us.
 */
@Component
public class MatchScorer {
    public static final String ALGORITHM_VERSION = "v1-weighted";

    static final int SKILLS_FULL_AT = 3;
    static final int INTERESTS_FULL_AT = 2;
    static final int EXPERIENCE_FULL_AT = 3;

    private static final Set<String> TECH_WORDS = Set.of(
            "computer", "information", "informatic", "technology", "software", "data", "electronic", "electrical",
            "mathematic", "statistic", "artificial", "intelligence", "engineering", "cse", "ise");
    private static final Map<String, String> CITY_ALIASES = Map.of(
            "bangalore", "bengaluru", "bombay", "mumbai", "gurgaon", "gurugram", "madras", "chennai", "calcutta", "kolkata");

    public record Scored(ComponentScores components, int total, List<String> reasons,
                         List<String> matchedSkills, List<String> matchedInterests) {}

    private record Dim(int score, String reason, List<String> matched) {}

    private final MatchingWeights w;

    public MatchScorer(MatchingWeights weights) { this.w = weights; }

    public Scored score(ProfileDto p, FounderCandidate c) {
        List<String> topicTexts = new ArrayList<>(nz(c.tags()));
        if (c.industry() != null) topicTexts.add(c.industry());
        Set<String> topics = Text.significant(topicTexts).keySet();

        Dim skills = skills(p, c);
        Dim industry = industry(p, topics);
        Dim education = education(p, topics);
        Dim experience = experience(p, topics);
        Dim location = location(p, c);

        double weighted = (w.skills() * skills.score() + w.industry() * industry.score()
                + w.education() * education.score() + w.experience() * experience.score()
                + w.location() * location.score()) / 100.0;

        List<String> reasons = new ArrayList<>();
        for (Dim d : List.of(skills, industry, education, experience, location)) {
            if (d.reason() != null) reasons.add(d.reason());
        }
        ComponentScores components = new ComponentScores(
                skills.score(), industry.score(), education.score(), experience.score(), location.score());
        return new Scored(components, (int) Math.round(weighted), reasons, skills.matched(), industry.matched());
    }

    private Dim skills(ProfileDto p, FounderCandidate c) {
        Set<String> tagKeys = nz(c.tags()).stream().map(Text::compact).collect(Collectors.toSet());
        String desc = c.description() == null ? "" : c.description().toLowerCase();
        Set<String> matched = new LinkedHashSet<>();
        for (String raw : nz(p.skills())) {
            if (raw == null || raw.isBlank()) continue;
            String skill = raw.trim();
            String key = Text.compact(skill);
            if ((!key.isEmpty() && tagKeys.contains(key)) || containsWord(desc, skill.toLowerCase())) matched.add(skill);
        }
        return matched.isEmpty() ? new Dim(0, null, List.of())
                : new Dim(pct(matched.size(), SKILLS_FULL_AT),
                        "Your skills match this startup's focus: " + String.join(", ", matched), List.copyOf(matched));
    }

    private Dim industry(ProfileDto p, Set<String> topics) {
        List<String> matched = new ArrayList<>();
        for (String interest : nz(p.interests())) {
            if (interest == null || interest.isBlank()) continue;
            if (Text.significant(List.of(interest)).keySet().stream().anyMatch(topics::contains)) matched.add(interest.trim());
        }
        return matched.isEmpty() ? new Dim(0, null, List.of())
                : new Dim(pct(matched.size(), INTERESTS_FULL_AT),
                        "This startup's focus matches your interests: " + String.join(", ", matched), List.copyOf(matched));
    }

    private Dim education(ProfileDto p, Set<String> topics) {
        String overlapField = null;
        String technicalLabel = null;
        for (EducationEntry e : nz(p.education())) {
            if (e == null) continue;
            String field = s(e.field());
            String qualification = s(e.qualification());
            String label = !field.isBlank() ? field : qualification;
            if (technicalLabel == null && Text.rawWords(field + " " + qualification).stream()
                    .map(Text::stem).anyMatch(TECH_WORDS::contains)) {
                technicalLabel = label;
            }
            if (overlapField == null && Text.significant(List.of(field)).keySet().stream().anyMatch(topics::contains)) {
                overlapField = field;
            }
        }
        if (overlapField != null) return new Dim(100, "Your studies in " + overlapField + " align with this startup's domain.", List.of());
        if (technicalLabel != null) return new Dim(50, "Your technical background (" + technicalLabel + ") suits an engineering role here.", List.of());
        return new Dim(0, null, List.of());
    }

    private Dim experience(ProfileDto p, Set<String> topics) {
        List<String> texts = new ArrayList<>();
        for (ExperienceEntry e : nz(p.experience())) {
            if (e == null) continue;
            texts.add(s(e.role()));
            texts.add(s(e.description()));
        }
        List<String> matched = Text.significant(texts).entrySet().stream()
                .filter(en -> topics.contains(en.getKey())).map(Map.Entry::getValue).toList();
        return matched.isEmpty() ? new Dim(0, null, List.of())
                : new Dim(pct(matched.size(), EXPERIENCE_FULL_AT),
                        "Your past work mentions things this startup does: " + String.join(", ", matched), List.copyOf(matched));
    }

    private Dim location(ProfileDto p, FounderCandidate c) {
        Set<String> places = c.location() == null ? Set.of()
                : Arrays.stream(c.location().split("[/,&]")).map(Text::compact).map(this::canonicalCity)
                        .filter(x -> !x.isEmpty()).collect(Collectors.toSet());
        boolean placeMatch = false;
        boolean indiaPreferred = false;
        for (String pref : nz(p.preferredLocations())) {
            String key = canonicalCity(Text.compact(pref));
            if (key.isEmpty()) continue;
            if (key.equals("india")) indiaPreferred = true;
            else if (places.contains(key)) placeMatch = true;
        }
        if (placeMatch) return new Dim(100, "Based in " + c.location() + ", one of your preferred locations.", List.of());
        if (indiaPreferred) return new Dim(100, "This is an India-based startup, as you prefer.", List.of());
        return new Dim(0, null, List.of());
    }

    private String canonicalCity(String key) { return CITY_ALIASES.getOrDefault(key, key); }

    private static boolean containsWord(String text, String word) {
        return Pattern.compile("(?<![a-z0-9+#])" + Pattern.quote(word) + "(?![a-z0-9+#])").matcher(text).find();
    }

    private static int pct(int matched, int fullAt) {
        return (int) Math.round(100.0 * Math.min(matched, fullAt) / fullAt);
    }

    private static String s(String v) { return v == null ? "" : v; }

    private static <T> List<T> nz(List<T> l) { return l == null ? List.of() : l; }
}
