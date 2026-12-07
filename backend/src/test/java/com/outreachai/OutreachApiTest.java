package com.outreachai;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.outreachai.support.IntegrationTestBase;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class OutreachApiTest extends IntegrationTestBase {

    private ResultActions event(String auth, String json) throws Exception {
        return mvc.perform(post("/api/outreach/events").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void tracker_showsLatestStatusPerFounder() throws Exception {
        Session s = register(uniqueEmail());
        String founderId = founderIdOf(s.bearer(), "Razorpay");
        String draftBody = mvc.perform(post("/api/drafts").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + founderId + "\"}"))
                .andReturn().getResponse().getContentAsString();
        String draftId = JsonPath.read(draftBody, "$.id");

        mvc.perform(get("/api/outreach").header("Authorization", s.bearer()))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("DRAFTED"));

        event(s.bearer(), """
                {"founderId":"%s","eventType":"CONTACTED","generatedEmailId":"%s","notes":"Sent from my own Gmail"}"""
                .formatted(founderId, draftId)).andExpect(status().isCreated());
        event(s.bearer(), """
                {"founderId":"%s","eventType":"REPLIED","notes":"Asked for my resume"}""".formatted(founderId))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/outreach").header("Authorization", s.bearer()))
                .andExpect(jsonPath("$.length()").value(1))       // one row per founder
                .andExpect(jsonPath("$[0].status").value("REPLIED"))
                .andExpect(jsonPath("$[0].notes").value("Asked for my resume"))
                .andExpect(jsonPath("$[0].startupName").value("Razorpay"));
    }

    @Test
    void systemOnlyStatuses_cannotBeSetByHand() throws Exception {
        Session s = register(uniqueEmail());
        String founderId = founderIdOf(s.bearer(), "Razorpay");
        event(s.bearer(), "{\"founderId\":\"" + founderId + "\",\"eventType\":\"TEST_SENT\"}")
                .andExpect(status().isBadRequest());
        event(s.bearer(), "{\"founderId\":\"" + founderId + "\",\"eventType\":\"DRAFTED\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownFounder_and_otherUsersDraft_areRejected() throws Exception {
        Session a = register(uniqueEmail());
        Session b = register(uniqueEmail());
        String founderId = founderIdOf(a.bearer(), "Razorpay");
        String draftBody = mvc.perform(post("/api/drafts").header("Authorization", a.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + founderId + "\"}"))
                .andReturn().getResponse().getContentAsString();
        String draftId = JsonPath.read(draftBody, "$.id");

        event(a.bearer(), "{\"founderId\":\"" + UUID.randomUUID() + "\",\"eventType\":\"CONTACTED\"}")
                .andExpect(status().isNotFound());
        event(b.bearer(), "{\"founderId\":\"" + founderId + "\",\"eventType\":\"CONTACTED\",\"generatedEmailId\":\""
                + draftId + "\"}").andExpect(status().isNotFound());
        mvc.perform(get("/api/outreach").header("Authorization", b.bearer())).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void draftForADifferentFounder_isRejected() throws Exception {
        Session s = register(uniqueEmail());
        String razorpay = founderIdOf(s.bearer(), "Razorpay");
        String hasura = founderIdOf(s.bearer(), "Hasura");
        String draftBody = mvc.perform(post("/api/drafts").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + razorpay + "\"}"))
                .andReturn().getResponse().getContentAsString();
        String draftId = JsonPath.read(draftBody, "$.id");
        event(s.bearer(), "{\"founderId\":\"" + hasura + "\",\"eventType\":\"CONTACTED\",\"generatedEmailId\":\""
                + draftId + "\"}").andExpect(status().isBadRequest());
    }
}
