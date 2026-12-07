package com.outreachai;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.outreachai.support.IntegrationTestBase;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class FounderDetailApiTest extends IntegrationTestBase {

    @Test
    void detail_showsSourcedFacts_matchForThisUser_andNoEmail() throws Exception {
        Session s = register(uniqueEmail());
        mvc.perform(put("/api/profile").header("Authorization", s.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"interests\":[\"Payments\"]}")).andExpect(status().isOk());
        String founderId = founderIdOf(s.bearer(), "Razorpay");

        mvc.perform(get("/api/founders/" + founderId).header("Authorization", s.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startup.name").value("Razorpay"))
                .andExpect(jsonPath("$.emailStatus").value("UNKNOWN"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.startup.sources[0].url", startsWith("http")))
                .andExpect(jsonPath("$.startup.sources[0].accessedAt").isNotEmpty())
                .andExpect(jsonPath("$.founderSources[0].url", startsWith("http")))
                .andExpect(jsonPath("$.founderSources[0].factType").isNotEmpty())
                .andExpect(jsonPath("$.reasons").isNotEmpty());
    }

    @Test
    void detail_unknownFounder_returns404() throws Exception {
        mvc.perform(get("/api/founders/" + UUID.randomUUID()).header("Authorization", register(uniqueEmail()).bearer()))
                .andExpect(status().isNotFound());
    }

    @Test
    void detail_requiresAuthentication() throws Exception {
        mvc.perform(get("/api/founders/" + UUID.randomUUID())).andExpect(status().isUnauthorized());
    }
}
