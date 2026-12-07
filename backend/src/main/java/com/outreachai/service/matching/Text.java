package com.outreachai.service.matching;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Small, deterministic text helpers shared by the scorer. */
final class Text {
    /** Words too generic to count as a topic match ("Backend Engineering" should match on "backend" only). */
    private static final Set<String> STOP = Set.of(
            "and", "or", "the", "of", "in", "for", "with", "to", "a", "an", "on", "at",
            "engineering", "engineer", "development", "developer", "software", "systems");

    private Text() {}

    /** "Spring Boot" and "spring-boot" both become "springboot". Keeps + and # so C++ and C# stay distinct. */
    static String compact(String s) {
        return s == null ? "" : s.toLowerCase().replaceAll("[^a-z0-9+#]", "");
    }

    static List<String> rawWords(String s) {
        if (s == null) return List.of();
        return java.util.Arrays.stream(s.toLowerCase().split("[^a-z0-9+#]+")).filter(w -> w.length() >= 2).toList();
    }

    /** Naive plural strip so "apis" == "api" and "payments" == "payment". */
    static String stem(String w) {
        return w.length() > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.substring(0, w.length() - 1) : w;
    }

    /** Non-generic words as stem -> first spelling seen (the spelling is used in human-readable reasons). */
    static Map<String, String> significant(Collection<String> texts) {
        Map<String, String> out = new LinkedHashMap<>();
        for (String t : texts) {
            for (String raw : rawWords(t)) {
                String stem = stem(raw);
                if (!STOP.contains(raw) && !STOP.contains(stem)) out.putIfAbsent(stem, raw);
            }
        }
        return out;
    }
}
