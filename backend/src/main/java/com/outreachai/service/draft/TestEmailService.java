package com.outreachai.service.draft;

import com.outreachai.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/** Sends a test email via SMTP (Brevo). The caller decides the recipient; it is always the user's own address. */
@Service
public class TestEmailService {
    private static final Logger log = LoggerFactory.getLogger(TestEmailService.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String host;
    private final String username;
    private final String from;

    public TestEmailService(ObjectProvider<JavaMailSender> sender,
                            @Value("${spring.mail.host:}") String host,
                            @Value("${spring.mail.username:}") String username,
                            @Value("${app.mail.from:}") String from) {
        this.sender = sender;
        this.host = host;
        this.username = username;
        this.from = from;
    }

    public void send(String to, String subject, String body) {
        JavaMailSender mailSender = sender.getIfAvailable();
        if (mailSender == null || host.isBlank() || username.isBlank() || from.isBlank()) {
            throw ApiException.serviceUnavailable(
                    "Test email is not configured on this server (set MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD and MAIL_FROM). "
                            + "Your draft is saved; you can copy it instead.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            mailSender.send(message);
        } catch (MailException e) {
            log.warn("Test email failed: {}", e.getMessage());   // never log the draft or credentials
            throw ApiException.badGateway("The email provider rejected or could not send the test email. Your draft is saved.");
        }
    }
}
