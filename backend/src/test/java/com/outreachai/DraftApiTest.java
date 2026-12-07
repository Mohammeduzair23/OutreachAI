package com.outreachai;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.outreachai.support.IntegrationTestBase;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class DraftApiTest extends IntegrationTestBase {

    private static final String PROFILE = """
            {"education":[{"institution":"PDA CE","qualification":"B.Tech","field":"ISE","status":"Pursuing"}],
             "skills":["Spring Boot"],"interests":["Payments"],"preferredLocations":["India"]}""";

    private String createDraft(String auth, String founderId) throws Exception {
        String body = mvc.perform(post("/api/drafts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + founderId + "\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private Session userWithProfile() throws Exception {
        Session s = register(uniqueEmail());
        mvc.perform(put("/api/profile").header("Authorization", s.bearer())
                .contentType(MediaType.APPLICATION_JSON).content(PROFILE)).andExpect(status().isOk());
        return s;
    }

    @Test
    void generate_buildsGroundedTemplateDraft() throws Exception {
        Session s = userWithProfile();
        String founderId = founderIdOf(s.bearer(), "Razorpay");
        mvc.perform(post("/api/drafts").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + founderId + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.generationMethod").value("TEMPLATE"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.startupName").value("Razorpay"))
                .andExpect(jsonPath("$.body", containsString("Test User")))
                .andExpect(jsonPath("$.body", containsString("Razorpay")))
                .andExpect(jsonPath("$.body", not(containsString("UNKNOWN"))));
    }

    @Test
    void generate_unknownFounder_returns404() throws Exception {
        mvc.perform(post("/api/drafts").header("Authorization", register(uniqueEmail()).bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void edit_savesSubjectAndBody_andRejectsBlank() throws Exception {
        Session s = userWithProfile();
        String id = createDraft(s.bearer(), founderIdOf(s.bearer(), "Hasura"));
        mvc.perform(put("/api/drafts/" + id).header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"My subject\",\"body\":\"My own words\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/drafts/" + id).header("Authorization", s.bearer()))
                .andExpect(jsonPath("$.subject").value("My subject"))
                .andExpect(jsonPath("$.body").value("My own words"));
        mvc.perform(put("/api/drafts/" + id).header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"subject\":\"\",\"body\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void drafts_arePrivateToTheirOwner() throws Exception {
        Session a = userWithProfile();
        Session b = register(uniqueEmail());
        String id = createDraft(a.bearer(), founderIdOf(a.bearer(), "Razorpay"));
        mvc.perform(get("/api/drafts/" + id).header("Authorization", b.bearer())).andExpect(status().isNotFound());
        mvc.perform(put("/api/drafts/" + id).header("Authorization", b.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"subject\":\"x\",\"body\":\"y\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/drafts/" + id + "/test-send").header("Authorization", b.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reviewed\":true}"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/drafts").header("Authorization", b.bearer())).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/api/drafts").header("Authorization", a.bearer())).andExpect(jsonPath("$[0].id").value(id));
    }

    @Test
    void testSend_requiresReview_andExplainsWhenMailIsNotConfigured() throws Exception {
        Session s = userWithProfile();
        String id = createDraft(s.bearer(), founderIdOf(s.bearer(), "Razorpay"));
        mvc.perform(post("/api/drafts/" + id + "/test-send").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reviewed\":false}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/drafts/" + id + "/test-send").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reviewed\":true}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error", containsString("not configured")));
        mvc.perform(get("/api/drafts/" + id).header("Authorization", s.bearer()))
                .andExpect(jsonPath("$.status").value("DRAFT"));   // draft untouched
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/api/drafts")).andExpect(status().isUnauthorized());
    }
}
