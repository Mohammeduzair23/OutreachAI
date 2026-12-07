package com.outreachai.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "outreach_events")
public class OutreachEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "founder_id", nullable = false)
    private UUID founderId;

    @Column(name = "generated_email_id")
    private UUID generatedEmailId;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    private String notes;

    @CreationTimestamp
    @Column(name = "occurred_at", nullable = false, updatable = false)
    private Instant occurredAt;

    protected OutreachEvent() {}

    public OutreachEvent(UUID userId, UUID founderId, UUID generatedEmailId, String eventType, String notes) {
        this.userId = userId;
        this.founderId = founderId;
        this.generatedEmailId = generatedEmailId;
        this.eventType = eventType;
        this.notes = notes;
    }
}
