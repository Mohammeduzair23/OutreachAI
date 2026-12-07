CREATE TABLE generated_emails (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID        NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
    founder_id        UUID        NOT NULL REFERENCES founders (id) ON DELETE RESTRICT,
    subject           TEXT        NOT NULL,
    body              TEXT        NOT NULL,
    generation_method VARCHAR(40) NOT NULL
        CHECK (generation_method IN ('AI', 'TEMPLATE', 'MANUAL')),
    status            VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'TEST_SENT', 'ARCHIVED')),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_generated_emails_user_created ON generated_emails (user_id, created_at DESC);

CREATE TABLE outreach_events (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID        NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
    founder_id         UUID        NOT NULL REFERENCES founders (id) ON DELETE RESTRICT,
    generated_email_id UUID        REFERENCES generated_emails (id)  ON DELETE SET NULL,
    event_type         VARCHAR(40) NOT NULL
        CHECK (event_type IN ('DRAFTED', 'TEST_SENT', 'CONTACTED', 'REPLIED', 'ARCHIVED')),
    notes              TEXT,
    occurred_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_outreach_events_user_occurred ON outreach_events (user_id, occurred_at DESC);
