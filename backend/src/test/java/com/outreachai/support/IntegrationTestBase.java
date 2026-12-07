package com.outreachai.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;

/** Real Postgres in Docker, so Flyway V1-V3 are exercised by every test. Never touches Neon. */
@SpringBootTest
@AutoConfigureMockMvc
public abstract class IntegrationTestBase {
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    static { POSTGRES.start(); }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        r.add("spring.datasource.username", POSTGRES::getUsername);
        r.add("spring.datasource.password", POSTGRES::getPassword);
        r.add("app.jwt.secret", () -> "test-secret-test-secret-test-secret-1234");
    }

    @Autowired protected MockMvc mvc;

    public record Session(UUID id, String token) {
        public String bearer() { return "Bearer " + token; }
    }

    protected static String uniqueEmail() { return "user-" + UUID.randomUUID() + "@test.dev"; }

    protected Session register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test User","email":"%s","password":"password123"}""".formatted(email)))
                .andReturn().getResponse().getContentAsString();
        return new Session(UUID.fromString(JsonPath.read(body, "$.id")), JsonPath.read(body, "$.token"));
    }

    /** Id of the first seeded founder of the named startup (via the recommendations endpoint). */
    protected String founderIdOf(String bearer, String startupName) throws Exception {
        String body = mvc.perform(get("/api/founders/recommendations?size=50").header("Authorization", bearer))
                .andReturn().getResponse().getContentAsString();
        List<String> ids = JsonPath.read(body, "$.items[?(@.startupName=='" + startupName + "')].founderId");
        return ids.get(0);
    }
}
