package com.outreachai;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.outreachai.support.IntegrationTestBase;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class ProfileApiTest extends IntegrationTestBase {

    @Test
    void newUser_getsEmptyProfile() throws Exception {
        mvc.perform(get("/api/profile").header("Authorization", register(uniqueEmail()).bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills").isEmpty())
                .andExpect(jsonPath("$.education").isEmpty());
    }

    @Test
    void update_savesCleanedProfile_andReadsItBack() throws Exception {
        String auth = register(uniqueEmail()).bearer();
        mvc.perform(put("/api/profile").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"education":[{"institution":"PDA CE","qualification":"B.Tech","field":"ISE","status":"Pursuing"}],
                                 "skills":["Java"," java ","","Spring Boot"],
                                 "experience":[{"company":"Acme","role":"Intern","duration":"2 months","description":"Built APIs"}],
                                 "interests":["Backend"],
                                 "preferredLocations":["India"]}"""))
                .andExpect(status().isOk());
        mvc.perform(get("/api/profile").header("Authorization", auth))
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.skills[0]").value("Java"))
                .andExpect(jsonPath("$.skills[1]").value("Spring Boot"))
                .andExpect(jsonPath("$.education[0].field").value("ISE"))
                .andExpect(jsonPath("$.experience[0].company").value("Acme"))
                .andExpect(jsonPath("$.preferredLocations[0]").value("India"));
    }

    @Test
    void profiles_areIsolatedPerUser() throws Exception {
        String a = register(uniqueEmail()).bearer();
        String b = register(uniqueEmail()).bearer();
        mvc.perform(put("/api/profile").header("Authorization", a).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"skills":["Java"]}""")).andExpect(status().isOk());
        mvc.perform(get("/api/profile").header("Authorization", b))
                .andExpect(jsonPath("$.skills").isEmpty());
    }

    @Test
    void update_tooLongSkill_returns400() throws Exception {
        mvc.perform(put("/api/profile").header("Authorization", register(uniqueEmail()).bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"skills":["%s"]}""".formatted("x".repeat(61))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void concurrentFirstRequests_createOneProfile_noDuplicateKeyError() throws Exception {
        String auth = register(uniqueEmail()).bearer();
        int n = 8;
        CountDownLatch go = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(n);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            results.add(pool.submit(() -> {
                go.await();
                return mvc.perform(get("/api/profile").header("Authorization", auth))
                        .andReturn().getResponse().getStatus();
            }));
        }
        go.countDown();
        for (Future<Integer> f : results) assertEquals(200, f.get());
        pool.shutdown();
    }
}
