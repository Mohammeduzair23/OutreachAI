package com.outreachai.service.matching;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CandidateRepository {
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {};

    /** Emails are deliberately not selected. */
    private static final String SELECT_BASE = """
            SELECT f.id AS founder_id, f.name AS founder_name, f.designation, f.linkedin_url,
                   s.id AS startup_id, s.name AS startup_name, s.website, s.industry, s.description,
                   s.location, s.stage, s.tags::text AS tags
            FROM founders f JOIN startups s ON s.id = f.startup_id
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public CandidateRepository(NamedParameterJdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    /** Filters are optional (null = no filter). */
    public List<FounderCandidate> find(String industry, String location, String stage) {
        String sql = SELECT_BASE + """
                WHERE (CAST(:industry AS text) IS NULL OR LOWER(s.industry) = LOWER(CAST(:industry AS text)))
                  AND (CAST(:location AS text) IS NULL OR s.location ILIKE '%' || CAST(:location AS text) || '%')
                  AND (CAST(:stage AS text) IS NULL OR LOWER(s.stage) = LOWER(CAST(:stage AS text)))
                """;
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("industry", industry).addValue("location", location).addValue("stage", stage);
        return jdbc.query(sql, params, this::map);
    }

    public Optional<FounderCandidate> findById(UUID founderId) {
        return jdbc.query(SELECT_BASE + " WHERE f.id = :id", new MapSqlParameterSource("id", founderId), this::map)
                .stream().findFirst();
    }

    private FounderCandidate map(ResultSet rs, int rowNum) throws SQLException {
        try {
            return new FounderCandidate(
                    rs.getObject("founder_id", UUID.class), rs.getString("founder_name"),
                    rs.getString("designation"), rs.getString("linkedin_url"),
                    rs.getObject("startup_id", UUID.class), rs.getString("startup_name"),
                    rs.getString("website"), rs.getString("industry"), rs.getString("description"),
                    rs.getString("location"), rs.getString("stage"),
                    mapper.readValue(rs.getString("tags"), STRING_LIST));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid tags JSON for founder " + rs.getString("founder_name"), e);
        }
    }
}
