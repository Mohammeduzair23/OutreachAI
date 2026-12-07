# Database Design --- OutreachAI

**Database:** PostgreSQL\
**Hosting target:** Neon or another PostgreSQL-compatible service\
**Design approach:** Relational schema with UUID primary keys, foreign
keys, timestamps, and JSONB only where flexible profile attributes are
useful.

## 1. Entity relationship overview

``` text
users 1 ───── 1 user_profiles
  |
  | 1
  +──────────< resume_documents
  |
  +──────────< generated_emails >────────── 1 founders
  |                                             |
  |                                             | many-to-1
  +──────────< outreach_events                  |
                                                |
startups 1 ───────────────────────────────────< founders
   |
   +──────────< startup_sources

founders 1 ──────────────────────────────────< founder_sources
```

A user owns their profile, resume documents, generated email drafts, and
outreach events. A startup can have multiple founders. Startup and
founder source records preserve provenance.

## 2. Tables

### 2.1 `users`

Stores authentication and account-level information.

  Column            PostgreSQL type   Rules
  ----------------- ----------------- -----------------------
  `id`              UUID              Primary key
  `name`            VARCHAR(120)      Not null
  `email`           VARCHAR(255)      Not null, unique
  `password_hash`   TEXT              Not null
  `created_at`      TIMESTAMPTZ       Not null, default now
  `updated_at`      TIMESTAMPTZ       Not null, default now

Never store a plaintext password.

### 2.2 `user_profiles`

Stores the user's confirmed professional background.

  Column                  PostgreSQL type   Rules
  ----------------------- ----------------- ----------------------------------
  `id`                    UUID              Primary key
  `user_id`               UUID              Not null, unique, FK to users
  `education`             JSONB             Structured education entries
  `skills`                JSONB             Array of confirmed skill strings
  `experience`            JSONB             Structured experience entries
  `interests`             JSONB             Array of interest strings
  `preferred_locations`   JSONB             Array of locations
  `updated_at`            TIMESTAMPTZ       Not null, default now

Keep the JSONB structure documented and validated by the backend. For a
larger product, frequently queried skills may be normalized into
separate tables.

### 2.3 `resume_documents`

Stores metadata about uploaded resumes. Prefer private object storage
for the actual file; do not expose a public file URL.

  Column                PostgreSQL type   Rules
  --------------------- ----------------- ---------------------------------------------
  `id`                  UUID              Primary key
  `user_id`             UUID              Not null, FK to users
  `storage_key`         TEXT              Private object key or controlled local path
  `original_filename`   VARCHAR(255)      Not null
  `content_type`        VARCHAR(100)      Not null
  `file_size_bytes`     BIGINT            Not null
  `extracted_text`      TEXT              Nullable; protect as personal data
  `processing_status`   VARCHAR(30)       Pending, Processed, Failed
  `created_at`          TIMESTAMPTZ       Not null, default now

### 2.4 `startups`

Stores the curated Indian startup dataset.

  Column          PostgreSQL type   Rules
  --------------- ----------------- -----------------------
  `id`            UUID              Primary key
  `name`          VARCHAR(200)      Not null
  `website`       TEXT              Nullable
  `industry`      VARCHAR(120)      Nullable
  `description`   TEXT              Nullable
  `location`      VARCHAR(160)      Nullable
  `stage`         VARCHAR(80)       Nullable
  `created_at`    TIMESTAMPTZ       Not null, default now
  `updated_at`    TIMESTAMPTZ       Not null, default now

Consider a normalized `industries` table only if multiple categories per
startup become necessary.

### 2.5 `founders`

Stores publicly sourced founder/contact information.

  -----------------------------------------------------------------------
  Column                  PostgreSQL type         Rules
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Primary key

  `startup_id`            UUID                    Not null, FK to
                                                  startups

  `name`                  VARCHAR(200)            Not null

  `designation`           VARCHAR(160)            Nullable

  `linkedin_url`          TEXT                    Nullable

  `email`                 VARCHAR(255)            Nullable

  `email_status`          VARCHAR(30)             Unknown, Unverified,
                                                  Verified, Invalid

  `email_verified_at`     TIMESTAMPTZ             Nullable

  `created_at`            TIMESTAMPTZ             Not null, default now

  `updated_at`            TIMESTAMPTZ             Not null, default now
  -----------------------------------------------------------------------

An email status of `Verified` should only be assigned after a documented
verification process. Do not infer email addresses from naming patterns
and label them verified.

### 2.6 `startup_sources`

Stores provenance for startup facts.

  Column          PostgreSQL type   Rules
  --------------- ----------------- --------------------------
  `id`            UUID              Primary key
  `startup_id`    UUID              Not null, FK to startups
  `source_url`    TEXT              Not null
  `source_name`   VARCHAR(160)      Nullable
  `accessed_at`   TIMESTAMPTZ       Not null
  `notes`         TEXT              Nullable

### 2.7 `founder_sources`

Stores provenance for founder and contact facts.

  Column          PostgreSQL type   Rules
  --------------- ----------------- -----------------------------------
  `id`            UUID              Primary key
  `founder_id`    UUID              Not null, FK to founders
  `source_url`    TEXT              Not null
  `source_name`   VARCHAR(160)      Nullable
  `fact_type`     VARCHAR(60)       Name, Role, Profile, Email, Other
  `accessed_at`   TIMESTAMPTZ       Not null
  `notes`         TEXT              Nullable

### 2.8 `generated_emails`

Stores user-owned email drafts.

  Column                PostgreSQL type   Rules
  --------------------- ----------------- ---------------------------
  `id`                  UUID              Primary key
  `user_id`             UUID              Not null, FK to users
  `founder_id`          UUID              Not null, FK to founders
  `subject`             TEXT              Not null
  `body`                TEXT              Not null
  `generation_method`   VARCHAR(40)       AI, Template, Manual
  `status`              VARCHAR(30)       Draft, TestSent, Archived
  `created_at`          TIMESTAMPTZ       Not null, default now
  `updated_at`          TIMESTAMPTZ       Not null, default now

Store only the minimum data needed to explain a generated draft. If
generation facts are retained, avoid storing unnecessary copies of
sensitive resume content.

### 2.9 `outreach_events`

Stores the history of user actions/status changes.

  -----------------------------------------------------------------------
  Column                  PostgreSQL type         Rules
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Primary key

  `user_id`               UUID                    Not null, FK to users

  `founder_id`            UUID                    Not null, FK to
                                                  founders

  `generated_email_id`    UUID                    Nullable, FK to
                                                  generated_emails

  `event_type`            VARCHAR(40)             Drafted, TestSent,
                                                  Contacted, Replied,
                                                  Archived

  `notes`                 TEXT                    Nullable

  `occurred_at`           TIMESTAMPTZ             Not null, default now
  -----------------------------------------------------------------------

For this assignment, `Contacted` must be a manually recorded status
only; the application must not send messages to real founders.

## 3. Suggested indexes and constraints

``` sql
CREATE UNIQUE INDEX uq_users_email ON users (LOWER(email));

CREATE INDEX idx_startups_industry ON startups (industry);
CREATE INDEX idx_startups_location ON startups (location);
CREATE INDEX idx_founders_startup_id ON founders (startup_id);
CREATE INDEX idx_founders_email_status ON founders (email_status);
CREATE INDEX idx_generated_emails_user_created
    ON generated_emails (user_id, created_at DESC);
CREATE INDEX idx_outreach_events_user_occurred
    ON outreach_events (user_id, occurred_at DESC);
```

Use foreign keys with deliberate delete behavior. For example, deleting
a user may cascade to that user's profile and drafts, while deleting a
startup with founders should be restricted until the related records are
handled. Add `CHECK` constraints or Java enums for status fields.

## 4. Matching score storage

For the MVP, calculate match scores when the user requests
recommendations. You do not need a permanent match table initially.

Return a response DTO containing: - Founder ID and startup ID - Overall
score (0--100) - Component scores - Human-readable match reasons

If recommendation history or analytics becomes important, introduce a
`match_results` table later with `user_id`, `founder_id`, component
scores, total score, algorithm version, and calculation timestamp.

## 5. Example profile JSON

``` json
{
  "education": [
    {
      "qualification": "Bachelor of Engineering",
      "field": "Computer Science",
      "status": "Pursuing"
    }
  ],
  "skills": ["Java", "Spring Boot", "React", "PostgreSQL"],
  "experience": [],
  "interests": ["Backend Engineering", "AI", "SaaS"],
  "preferredLocations": ["India"]
}
```

Only save facts confirmed by the user. Treat model-extracted data as
suggestions until confirmed.

## 6. Data lifecycle and privacy

-   Keep resume files in private storage and enforce per-user
    authorization.
-   Define a retention/deletion policy for uploaded resumes and
    extracted text.
-   Do not expose private resume paths or storage keys to the browser.
-   Keep source URLs and access dates for public startup/founder data.
-   Store email verification status and date, not just a boolean.
-   Do not store SMTP passwords or provider secrets in database rows.
-   Use database migrations (for example, Flyway) so schema changes are
    versioned.

## 7. Implementation order

1.  Create `users` and `user_profiles`.
2.  Create `startups`, `founders`, and source tables.
3.  Import and validate the initial CSV dataset.
4.  Create `generated_emails` and `outreach_events`.
5.  Add indexes, constraints, and migrations.
6.  Test user isolation and foreign-key behavior.
