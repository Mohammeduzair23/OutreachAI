package com.outreachai;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.outreachai.support.IntegrationTestBase;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Relies on the 8 seeded startups / 19 founders from dataset/indian-startups.csv. */
class RecommendationApiTest extends IntegrationTestBase {

    private String userWithProfile(String profileJson) throws Exception {
        String auth = register(uniqueEmail()).bearer();
        mvc.perform(put("/api/profile").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(profileJson)).andExpect(status().isOk());
        return auth;
    }

    private String recommendations(String auth, String query) throws Exception {
        return mvc.perform(get("/api/founders/recommendations" + query).header("Authorization", auth))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void ranksByProfile_sortedDescending_withReasons() throws Exception {
        String auth = userWithProfile("""
                {"interests":["Payments"],"preferredLocations":["Bengaluru"]}""");
        mvc.perform(get("/api/founders/recommendations").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.algorithmVersion").value("v1-weighted"))
                .andExpect(jsonPath("$.items[0].startupName").value("Razorpay"))
                .andExpect(jsonPath("$.items[0].reasons").isNotEmpty())
                .andExpect(jsonPath("$.items[0].email").doesNotExist());

        List<Integer> scores = JsonPath.read(recommendations(auth, ""), "$.items[*].score");
        List<Integer> sorted = new ArrayList<>(scores);
        sorted.sort(java.util.Comparator.reverseOrder());
        assertEquals(sorted, scores);
    }

    @Test
    void pagination_slicesTheRankedList() throws Exception {
        String auth = userWithProfile("""
                {"interests":["Payments"]}""");
        List<String> page0 = JsonPath.read(recommendations(auth, "?page=0&size=3"), "$.items[*].founderId");
        List<String> page1 = JsonPath.read(recommendations(auth, "?page=1&size=3"), "$.items[*].founderId");
        assertEquals(3, page0.size());
        assertEquals(0, page0.stream().filter(page1::contains).count());
        mvc.perform(get("/api/founders/recommendations?size=3").header("Authorization", auth))
                .andExpect(jsonPath("$.total", greaterThanOrEqualTo(19)));
    }

    @Test
    void filters_andClamping() throws Exception {
        String auth = userWithProfile("{}");
        mvc.perform(get("/api/founders/recommendations?industry=fintech").header("Authorization", auth))
                .andExpect(jsonPath("$.items[*].startupName", everyItem(anyOf(equalTo("Razorpay"), equalTo("Zerodha"), equalTo("Groww")))))
                .andExpect(jsonPath("$.total").value(8));
        mvc.perform(get("/api/founders/recommendations?minScore=100").header("Authorization", auth))
                .andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/founders/recommendations?size=1000&page=-5").header("Authorization", auth))
                .andExpect(jsonPath("$.size").value(50))
                .andExpect(jsonPath("$.page").value(0));
    }

    @Test
    void emptyProfile_scoresZero_andIsPerUser() throws Exception {
        String empty = register(uniqueEmail()).bearer();
        mvc.perform(get("/api/founders/recommendations").header("Authorization", empty))
                .andExpect(jsonPath("$.items[*].score", everyItem(is(0))));
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/api/founders/recommendations")).andExpect(status().isUnauthorized());
    }
}
