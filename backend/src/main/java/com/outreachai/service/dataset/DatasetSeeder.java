package com.outreachai.service.dataset;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.sql.Date;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Loads dataset/indian-startups.csv (one row per founder) on startup.
 * Idempotent: relies on the unique indexes from V2, so re-running updates rows instead of duplicating them.
 * Emails are never imported: every founder stays email_status = UNKNOWN until a documented verification exists.
 */
@Component
public class DatasetSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DatasetSeeder.class);
    private static final String CSV_PATH = "dataset/indian-startups.csv";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final ObjectMapper mapper;

    public DatasetSeeder(JdbcTemplate jdbc, TransactionTemplate tx, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.mapper = mapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        log.info("Dataset seeded: {} founder rows", seed());
    }

    /** All-or-nothing: a bad row aborts the whole import and nothing is written. */
    public int seed() {
        List<CSVRecord> rows = read();
        tx.executeWithoutResult(status -> rows.forEach(this::upsert));
        return rows.size();
    }

    private List<CSVRecord> read() {
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader().setSkipHeaderRecord(true).setTrim(true).setIgnoreEmptyLines(true).build();
        try (Reader reader = new InputStreamReader(new ClassPathResource(CSV_PATH).getInputStream(), StandardCharsets.UTF_8);
             CSVParser parser = format.parse(reader)) {
            return parser.getRecords();
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read " + CSV_PATH, e);
        }
    }

    private void upsert(CSVRecord r) {
        LocalDate accessed = date(r, "accessed_on");

        UUID startupId = jdbc.queryForObject("""
                INSERT INTO startups (name, website, industry, description, location, stage, tags)
                VALUES (?, ?, ?, ?, ?, ?, ?::jsonb)
                ON CONFLICT (LOWER(name)) DO UPDATE SET
                    website = EXCLUDED.website, industry = EXCLUDED.industry, description = EXCLUDED.description,
                    location = EXCLUDED.location, stage = EXCLUDED.stage, tags = EXCLUDED.tags, updated_at = now()
                RETURNING id""", UUID.class,
                req(r, "startup_name"), opt(r, "website"), opt(r, "industry"), opt(r, "description"),
                opt(r, "location"), opt(r, "stage"), tagsJson(r));

        jdbc.update("""
                INSERT INTO startup_sources (startup_id, source_url, source_name, accessed_at)
                VALUES (?, ?, ?, ?) ON CONFLICT (startup_id, source_url) DO NOTHING""",
                startupId, url(r, "startup_source_url", true), opt(r, "startup_source_name"), Date.valueOf(accessed));

        UUID founderId = jdbc.queryForObject("""
                INSERT INTO founders (startup_id, name, designation, linkedin_url)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (startup_id, LOWER(name)) DO UPDATE SET
                    designation = EXCLUDED.designation, linkedin_url = EXCLUDED.linkedin_url, updated_at = now()
                RETURNING id""", UUID.class,
                startupId, req(r, "founder_name"), opt(r, "designation"), url(r, "linkedin_url", false));

        String founderSource = url(r, "founder_source_url", true);
        String sourceName = opt(r, "founder_source_name");
        List<String> facts = opt(r, "designation") == null ? List.of("NAME") : List.of("NAME", "ROLE");
        for (String fact : facts) {
            jdbc.update("""
                    INSERT INTO founder_sources (founder_id, source_url, source_name, fact_type, accessed_at)
                    VALUES (?, ?, ?, ?, ?) ON CONFLICT (founder_id, source_url, fact_type) DO NOTHING""",
                    founderId, founderSource, sourceName, fact, Date.valueOf(accessed));
        }
    }

    // ---- helpers: every error names the CSV row so a bad entry is easy to find ----

    private static String opt(CSVRecord r, String col) {
        String v = r.get(col);
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static String req(CSVRecord r, String col) {
        String v = opt(r, col);
        if (v == null) throw new IllegalStateException(where(r) + ": '" + col + "' is required");
        return v;
    }

    private static String url(CSVRecord r, String col, boolean required) {
        String v = required ? req(r, col) : opt(r, col);
        if (v != null && !v.startsWith("http://") && !v.startsWith("https://")) {
            throw new IllegalStateException(where(r) + ": '" + col + "' must be an http(s) URL");
        }
        return v;
    }

    private static LocalDate date(CSVRecord r, String col) {
        try {
            return LocalDate.parse(req(r, col));
        } catch (DateTimeParseException e) {
            throw new IllegalStateException(where(r) + ": '" + col + "' must be yyyy-MM-dd");
        }
    }

    private String tagsJson(CSVRecord r) {
        String raw = opt(r, "tags");
        List<String> tags = raw == null ? List.of()
                : Arrays.stream(raw.split("\\|")).map(String::trim).map(String::toLowerCase)
                        .filter(t -> !t.isEmpty()).distinct().toList();
        try {
            return mapper.writeValueAsString(tags);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(where(r) + ": invalid tags", e);
        }
    }

    private static String where(CSVRecord r) {
        return "CSV data row " + r.getRecordNumber();
    }
}
