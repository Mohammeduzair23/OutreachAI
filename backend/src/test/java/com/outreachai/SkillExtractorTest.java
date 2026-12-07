package com.outreachai;

import static org.assertj.core.api.Assertions.assertThat;

import com.outreachai.service.resume.SkillExtractor;
import org.junit.jupiter.api.Test;

class SkillExtractorTest {

    @Test
    void matchesWholeTermsOnly() {
        assertThat(SkillExtractor.extract("I know JavaScript")).contains("JavaScript").doesNotContain("Java");
        assertThat(SkillExtractor.extract("PostgreSQL and MySQL")).contains("PostgreSQL", "MySQL").doesNotContain("SQL");
        assertThat(SkillExtractor.extract("GitHub")).contains("GitHub").doesNotContain("Git");
    }

    @Test
    void handlesPunctuationAndCase() {
        assertThat(SkillExtractor.extract("Stack: java, spring boot; C++, Node.js."))
                .contains("Java", "Spring Boot", "C++", "Node.js");
    }

    @Test
    void returnsEmptyWhenNothingMatches() {
        assertThat(SkillExtractor.extract("I enjoy cooking")).isEmpty();
    }
}
