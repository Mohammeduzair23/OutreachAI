CREATE TABLE startups (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(200) NOT NULL,
    website     TEXT,
    industry    VARCHAR(120),
    description TEXT,
    location    VARCHAR(160),
    stage       VARCHAR(80),
    tags        JSONB        NOT NULL DEFAULT '[]',   -- keywords used by the matching service
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_startups_name     ON startups (LOWER(name));   -- makes the CSV seeder idempotent
CREATE INDEX        idx_startups_industry ON startups (industry);
CREATE INDEX        idx_startups_location ON startups (location);

CREATE TABLE founders (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    startup_id        UUID         NOT NULL REFERENCES startups (id) ON DELETE RESTRICT,
    name              VARCHAR(200) NOT NULL,
    designation       VARCHAR(160),
    linkedin_url      TEXT,
    email             VARCHAR(255),
    email_status      VARCHAR(30)  NOT NULL DEFAULT 'UNKNOWN'
        CHECK (email_status IN ('UNKNOWN', 'UNVERIFIED', 'VERIFIED', 'INVALID')),
    email_verified_at TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (email_status <> 'VERIFIED' OR (email IS NOT NULL AND email_verified_at IS NOT NULL))
);
CREATE UNIQUE INDEX uq_founders_startup_name ON founders (startup_id, LOWER(name));
CREATE INDEX        idx_founders_email_status ON founders (email_status);

CREATE TABLE startup_sources (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    startup_id  UUID         NOT NULL REFERENCES startups (id) ON DELETE CASCADE,
    source_url  TEXT         NOT NULL,
    source_name VARCHAR(160),
    accessed_at TIMESTAMPTZ  NOT NULL,
    notes       TEXT,
    UNIQUE (startup_id, source_url)
);

CREATE TABLE founder_sources (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    founder_id  UUID         NOT NULL REFERENCES founders (id) ON DELETE CASCADE,
    source_url  TEXT         NOT NULL,
    source_name VARCHAR(160),
    fact_type   VARCHAR(60)  NOT NULL
        CHECK (fact_type IN ('NAME', 'ROLE', 'PROFILE', 'EMAIL', 'OTHER')),
    accessed_at TIMESTAMPTZ  NOT NULL,
    notes       TEXT,
    UNIQUE (founder_id, source_url, fact_type)
);
