package com.outreachai;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.outreachai.support.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** Mail is "configured" here but the SMTP sender is a mock: nothing leaves the machine. */
class TestSendConfiguredTest extends IntegrationTestBase {
    @MockitoBean JavaMailSender mailSender;

    @DynamicPropertySource
    static void mail(DynamicPropertyRegistry r) {
        r.add("spring.mail.host", () -> "smtp.test.invalid");
        r.add("spring.mail.username", () -> "smtp-user");
        r.add("app.mail.from", () -> "sender@test.dev");
    }

    private String newDraft(Session s) throws Exception {
        String founderId = founderIdOf(s.bearer(), "Razorpay");
        String body = mvc.perform(post("/api/drafts").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"founderId\":\"" + founderId + "\"}"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void testSend_goesOnlyToTheAccountsOwnAddress_andMarksDraft() throws Exception {
        String email = uniqueEmail();
        Session s = register(email);
        String id = newDraft(s);

        mvc.perform(post("/api/drafts/" + id + "/test-send").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reviewed\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("TEST_SENT"));

        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(sent.capture());
        assertArrayEquals(new String[] {email}, sent.getValue().getTo());
        assertEquals("sender@test.dev", sent.getValue().getFrom());
        assertTrue(sent.getValue().getSubject().startsWith("[TEST] "));
        assertTrue(sent.getValue().getText().contains("NOT sent to them"));

        mvc.perform(get("/api/outreach").header("Authorization", s.bearer()))
                .andExpect(jsonPath("$[0].status").value("TEST_SENT"));
    }

    @Test
    void providerFailure_returns502_andKeepsTheDraft() throws Exception {
        Session s = register(uniqueEmail());
        String id = newDraft(s);
        doThrow(new MailSendException("boom")).when(mailSender).send(any(SimpleMailMessage.class));

        mvc.perform(post("/api/drafts/" + id + "/test-send").header("Authorization", s.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reviewed\":true}"))
                .andExpect(status().isBadGateway());
        mvc.perform(get("/api/drafts/" + id).header("Authorization", s.bearer()))
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }
}
