package com.outreachai.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "generated_emails")
public class GeneratedEmail {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "founder_id", nullable = false)
    private UUID founderId;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false)
    private String body;

    @Column(name = "generation_method", nullable = false)
    private String generationMethod;

    @Column(nullable = false)
    private String status = "DRAFT";

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected GeneratedEmail() {}

    public GeneratedEmail(UUID userId, UUID founderId, String subject, String body, String generationMethod) {
        this.userId = userId;
        this.founderId = founderId;
        this.subject = subject;
        this.body = body;
        this.generationMethod = generationMethod;
    }

    public UUID getId() { return id; }
    public UUID getFounderId() { return founderId; }
    public String getSubject() { return subject; }
    public String getBody() { return body; }
    public String getGenerationMethod() { return generationMethod; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void setSubject(String subject) { this.subject = subject; }
    public void setBody(String body) { this.body = body; }
    public void setStatus(String status) { this.status = status; }
}
