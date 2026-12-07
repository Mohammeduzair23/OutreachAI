package com.outreachai.service.draft;

import com.outreachai.dto.EducationEntry;
import com.outreachai.dto.ExperienceEntry;
import com.outreachai.dto.ProfileDto;
import com.outreachai.service.matching.FounderCandidate;
import com.outreachai.service.matching.MatchScorer;
import java.util.ArrayList;
import java.util.List;

/**
 * Deterministic cold-email draft. Every sentence is built only from (a) the user's confirmed profile
 * and (b) the startup/founder record. Missing facts are omitted, never invented: no shared history,
 * no hiring intent, no claims about the founder's interests.
 */
public final class EmailTemplate {
    public record Email(String subject, String body) {}

    private static final int MAX_LISTED = 4;

    private EmailTemplate() {}

    public static Email build(String userName, ProfileDto p, FounderCandidate c, MatchScorer.Scored match) {
        String startup = c.startupName();

        String topFact = !match.matchedSkills().isEmpty() ? match.matchedSkills().get(0)
                : !match.matchedInterests().isEmpty() ? match.matchedInterests().get(0) : null;
        String subject = "Reaching out about " + startup + (topFact == null ? "" : " (" + topFact + ")");

        List<String> paragraphs = new ArrayList<>();
        paragraphs.add("Hi " + firstName(c.founderName()) + ",");

        // Who I am: confirmed education and most recent experience
        StringBuilder about = new StringBuilder("I'm " + userName + educationClause(p) + ".");
        String work = experienceSentence(p);
        if (work != null) about.append(' ').append(work);
        paragraphs.add(about.toString());

        // Why this startup: sourced record facts + the overlap we actually found
        StringBuilder why = new StringBuilder("I came across " + startup);
        if (known(c.industry())) why.append(" and was interested in what you're building in ").append(c.industry());
        why.append('.');
        if (!match.matchedSkills().isEmpty()) {
            why.append(" My skills in ").append(joinAnd(match.matchedSkills()))
               .append(" line up with ").append(startup).append("'s focus.");
        } else if (!nz(p.skills()).isEmpty()) {
            why.append(" I mainly work with ").append(joinAnd(p.skills())).append('.');
        }
        if (!match.matchedInterests().isEmpty()) {
            why.append(" I'm especially interested in ").append(joinAnd(match.matchedInterests()))
               .append(", which is close to what ").append(startup).append(" does.");
        }
        paragraphs.add(why.toString());

        paragraphs.add("If you're open to it, I'd welcome a short conversation about whether there is a way for me to "
                + "contribute at " + startup + ", or a pointer to the right person to speak with.");
        paragraphs.add("Thanks for your time,\n" + userName);

        return new Email(subject, String.join("\n\n", paragraphs));
    }

    private static String educationClause(ProfileDto p) {
        for (EducationEntry e : nz(p.education())) {
            if (e == null) continue;
            String q = s(e.qualification()).trim();
            String f = s(e.field()).trim();
            String inst = s(e.institution()).trim();
            String study = !f.isEmpty() ? (q.isEmpty() ? f : f + " (" + q + ")") : q;
            if (study.isEmpty()) continue;
            boolean pursuing = s(e.status()).toLowerCase().contains("pursu");
            return (pursuing ? ", currently studying " : ", with a background in ") + study
                    + (inst.isEmpty() ? "" : (pursuing ? " at " : " from ") + inst);
        }
        return "";
    }

    private static String experienceSentence(ProfileDto p) {
        for (ExperienceEntry e : nz(p.experience())) {
            if (e == null) continue;
            String role = s(e.role()).trim();
            String company = s(e.company()).trim();
            if (!role.isEmpty() && !company.isEmpty()) return "I have worked as " + role + " at " + company + ".";
        }
        return null;
    }

    private static String firstName(String full) {
        String t = full == null ? "" : full.trim();
        int space = t.indexOf(' ');
        return space > 0 ? t.substring(0, space) : (t.isEmpty() ? "there" : t);
    }

    /** "A", "A and B", "A, B and C" (at most MAX_LISTED items). */
    static String joinAnd(List<String> items) {
        List<String> l = items.size() > MAX_LISTED ? items.subList(0, MAX_LISTED) : items;
        if (l.size() == 1) return l.get(0);
        return String.join(", ", l.subList(0, l.size() - 1)) + " and " + l.get(l.size() - 1);
    }

    private static boolean known(String v) { return v != null && !v.isBlank() && !v.equalsIgnoreCase("UNKNOWN"); }

    private static String s(String v) { return v == null ? "" : v; }

    private static <T> List<T> nz(List<T> l) { return l == null ? List.of() : l; }
}
