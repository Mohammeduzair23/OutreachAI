package com.outreachai.service.resume;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Deterministic skill suggestions: whole-term, case-insensitive match against a fixed list.
 * Starter list; extend as needed. Suggestions only, the user confirms them.
 */
public final class SkillExtractor {
    private record Skill(String name, Pattern pattern) {}

    private static final List<String> TERMS = List.of(
            "Java", "Spring Boot", "Spring", "Hibernate", "JPA", "Maven", "Gradle", "Kotlin",
            "Python", "Django", "Flask", "FastAPI", "JavaScript", "TypeScript", "React", "Next.js",
            "Angular", "Vue", "Node.js", "HTML", "CSS", "Tailwind CSS", "Redux",
            "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Kafka", "RabbitMQ",
            "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "GitHub", "CI/CD", "Linux", "Jenkins", "Terraform",
            "REST API", "GraphQL", "Microservices", "JWT", "Flyway", "JUnit", "Mockito", "Selenium",
            "C++", "C#", ".NET", "Golang", "Rust", "PHP", "Flutter", "Android", "Firebase",
            "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch", "Pandas", "NumPy",
            "Data Structures", "Algorithms", "Figma", "Power BI", "Tableau");

    private static final List<Skill> SKILLS = TERMS.stream()
            .map(t -> new Skill(t, Pattern.compile(
                    "(?<![A-Za-z0-9+#])" + Pattern.quote(t) + "(?![A-Za-z0-9+#])", Pattern.CASE_INSENSITIVE)))
            .toList();

    private SkillExtractor() {}

    public static List<String> extract(String text) {
        List<String> found = new ArrayList<>();
        for (Skill s : SKILLS) {
            if (s.pattern().matcher(text).find()) found.add(s.name());
        }
        return found;
    }
}
