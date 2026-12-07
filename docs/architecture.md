# System Architecture --- OutreachAI

## 1. Architecture goals

-   Deliver the assignment's complete user journey with a small,
    understandable system.
-   Reuse familiar technologies: React, Spring Boot, and PostgreSQL.
-   Keep matching deterministic and explainable.
-   Use AI only where language understanding or generation adds value.
-   Ensure the deployed demo works even when a developer's laptop is
    offline.
-   Avoid mandatory paid APIs and keep secrets out of the repository.

## 2. Recommended technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Web frontend            React + Vite            Screens and user
                                                  interactions

  Styling                 Tailwind CSS            Responsive interface

  Backend                 Java + Spring Boot      REST API, validation,
                                                  business logic

  Authentication          Spring Security + JWT   Authentication and
                                                  authorization

  Database                PostgreSQL (Neon)       Users, startups,
                                                  founders, drafts,
                                                  events

  Database migrations     Flyway                  Versioned schema
                                                  changes

  PDF text extraction     Apache PDFBox           Extract text from PDF
                                                  resumes

  AI development runtime  Ollama + a small local  Local experimentation
                          model                   for profile
                                                  extraction/email
                                                  drafting

  Matching                Java weighted-scoring   Deterministic founder
                          service                 ranking

  Email                   Spring Mail / SMTP      Test email to the
                                                  user's own address only

  Frontend hosting        Vercel                  Serve React application

  Backend hosting         Render or another       Run Spring Boot API
                          Java-capable host       

  File storage            Private object storage  Store uploaded CV files
                          or temporary local      securely
                          storage for a demo      

  Version control         Git + GitHub            Source history and
                                                  README
  -----------------------------------------------------------------------

Hosting availability, free-tier limits, sleep behavior, and current
pricing must be checked before deployment. Do not assume that every
provider's free tier will run a Java service or persistent files
indefinitely.

## 3. High-level system diagram

``` text
                         USER BROWSER
                              |
                              v
                      REACT + VITE APP
                           (Vercel)
                              |
                        HTTPS REST API
                              |
                              v
                    SPRING BOOT APPLICATION
                         (Cloud host)
                              |
       +----------------------+----------------------+
       |                      |                      |
       v                      v                      v
  Profile/Resume          Discovery &             Email/
     Service             Matching Service       Outreach Service
       |                      |                      |
       v                      v                      v
   PDFBox              PostgreSQL queries       Draft storage
       |                      |                      |
       +----------------------+----------------------+
                              |
                              v
                       POSTGRESQL
                         (Neon)
                              |
                              v
                  Startups, Founders, Sources,
                   Profiles, Drafts, Events

                 OPTIONAL AI INTEGRATION
                              |
                              v
                    AI GENERATION ADAPTER
                       /              \
                      v                v
             Local Ollama         Template fallback
             (development)        (always available)
```

## 4. Main backend modules

### 4.1 Authentication module

-   Register and authenticate users.
-   Hash passwords.
-   Issue and validate access tokens.
-   Enforce ownership checks for profiles, resumes, and drafts.

### 4.2 Profile module

-   Accept profile details.
-   Accept PDF uploads.
-   Validate file size and type.
-   Use PDFBox to extract text.
-   Optionally call the AI adapter to propose structured profile fields.
-   Require the user to review and confirm extracted facts.

### 4.3 Startup and founder data module

-   Read curated startup/founder records from PostgreSQL.
-   Preserve source URLs and collection dates.
-   Support CSV import through a controlled admin/import process.
-   Never fabricate missing founder information.

### 4.4 Discovery and matching module

-   Filter eligible startup/founder records.
-   Calculate weighted component scores.
-   Return ranked results with explanations.
-   Keep algorithm weights configurable and versioned.

Suggested initial weights (heuristics to tune with sample data): -
Skills/domain relevance: 35% - Industry interest: 25% - Education
relevance: 15% - Experience relevance: 15% - Location preference: 10%

### 4.5 Email module

-   Build a prompt or template from confirmed profile facts and sourced
    founder/company facts.
-   Generate a short draft through the AI adapter when available.
-   Validate output and avoid unsupported claims.
-   Save the draft.
-   Allow editing.
-   Restrict test sending to the user's own address for this assignment.

### 4.6 Outreach module

-   Record draft and test-send events.
-   Allow manual status updates.
-   Show history and current status.
-   Do not send emails to real founders during the assignment.

## 5. Ollama: what it does and what it does not do

Ollama is a runtime for running supported open-weight models on a
machine or server. It is not a frontend framework, database, or hosting
provider. It exposes a local HTTP API, commonly on
`http://localhost:11434`.

In this project, an Ollama model can help with: - Turning resume text
into a structured profile proposal. - Rewriting an email draft into
concise, natural language. - Producing alternative subject lines. -
Extracting relevant facts from supplied text.

Do not rely on an LLM for: - Storing startup/founder records. -
Searching the database. - Exact skill-set overlap calculations. - Email
verification. - Deciding whether an email address is real. - Outreach
tracking.

Use PDFBox for PDF text extraction, PostgreSQL for persistence, and Java
code for deterministic matching. An LLM can make mistakes, so extracted
profile fields must be user-confirmed and generated emails must be
reviewed.

## 6. The local Ollama versus deployment issue

### Local development

When React and Spring Boot run on your laptop, Spring Boot can call
Ollama at:

``` text
http://localhost:11434
```

The request path is:

``` text
Browser -> React (localhost) -> Spring Boot (localhost)
                                  |
                                  v
                           Ollama (localhost)
                                  |
                                  v
                              Local model
```

The model runs on your laptop and uses its CPU/RAM and, when
supported/configured, GPU resources. Your laptop must be on and Ollama
must be running for AI requests to work.

### What changes after deployment?

If Spring Boot is deployed to a cloud host, `localhost` means the cloud
server itself. It does not mean your laptop.

Therefore this will NOT work from a deployed backend:

``` text
Cloud Spring Boot -> http://localhost:11434
```

It tries to find Ollama on the cloud backend machine. It cannot
automatically reach the Ollama process on your personal computer.

Vercel hosts the frontend; it does not automatically host or expose the
Ollama model running on your laptop.

### Three valid deployment choices

**Choice A --- Local Ollama for development, template fallback in the
deployed demo (recommended for a short, frugal assignment)**

``` text
LOCAL DEVELOPMENT
Spring Boot -> AI adapter -> Ollama on developer laptop
                         -> Template fallback if Ollama is off

DEPLOYED DEMO
Vercel React -> Cloud Spring Boot -> Template generator
                                -> PostgreSQL
```

Advantages: - No GPU server to provision. - No model API key required. -
Deployed core workflow remains available. - You can demonstrate real
local model integration in a recorded walkthrough or local run
instructions.

Trade-off: - The deployed demo does not provide LLM-generated text
unless a cloud model endpoint is added. Be explicit about this in the
README and methodology document.

**Choice B --- Host Ollama on a cloud VM**

``` text
Vercel React -> Spring Boot host -> secured Ollama VM -> model
```

This provides cloud AI access, but you must provision and maintain a
machine with enough RAM/compute (and potentially a GPU), secure the
endpoint, manage model downloads, monitor uptime, and account for
hosting costs. Do not expose Ollama's port publicly without proper
network restrictions and authentication. This is likely unnecessary for
the assignment deadline.

**Choice C --- Use a hosted model service**

``` text
Vercel React -> Spring Boot host -> hosted model endpoint
```

This can make AI available while your laptop is off. But it introduces
provider terms, quotas, possible costs, credentials, and network
dependencies. The assignment says no API keys are needed and encourages
open-source/free tools, so verify that any service you choose complies
with the brief. Never put credentials in frontend code or GitHub.

## 7. Recommended AI adapter design

Do not call Ollama directly from controllers. Put a small interface
between business logic and the model provider.

``` java
public interface TextGenerationService {
    String generateProfileJson(String resumeText);
    String generateEmail(String prompt);
}
```

Possible implementations:

``` text
TextGenerationService
        |
        +-- OllamaTextGenerationService
        |
        +-- TemplateTextGenerationService
```

A coordinator can attempt the configured AI implementation and fall back
when it is unavailable:

``` java
public String generateEmail(String prompt) {
    try {
        return ollamaTextGenerationService.generateEmail(prompt);
    } catch (Exception ex) {
        return templateTextGenerationService.generateEmail(prompt);
    }
}
```

In production, use explicit timeouts, limited retries, useful logs, and
a clear response field such as `generationMethod: "OLLAMA"` or
`"TEMPLATE"`. Do not silently claim that an AI model generated a
template response.

Configuration should be environment-specific:

``` properties
# Local development
ai.provider=ollama
ai.ollama.base-url=http://localhost:11434
ai.ollama.model=${OLLAMA_MODEL:qwen2.5:3b}
```

For the deployed environment, configure the template provider unless a
secured cloud model endpoint has actually been deployed:

``` properties
# Deployed demo example
ai.provider=template
```

Do not commit `.env` files, passwords, SMTP credentials, JWT secrets, or
provider tokens.

## 8. API outline

Suggested REST endpoints (final paths can be adjusted during
implementation):

  ------------------------------------------------------------------------------------
  Method                  Endpoint                             Purpose
  ----------------------- ------------------------------------ -----------------------
  POST                    `/api/auth/register`                 Register

  POST                    `/api/auth/login`                    Login

  GET                     `/api/profile`                       Get current user's
                                                               profile

  PUT                     `/api/profile`                       Update profile

  POST                    `/api/resumes`                       Upload and process PDF

  GET                     `/api/startups`                      Browse/filter startups

  GET                     `/api/founders/recommendations`      Get ranked founder
                                                               recommendations

  GET                     `/api/founders/{id}`                 Get founder and startup
                                                               details

  POST                    `/api/founders/{id}/email-drafts`    Generate a draft

  PUT                     `/api/email-drafts/{id}`             Edit/save a draft

  POST                    `/api/email-drafts/{id}/test-send`   Send test email to
                                                               user's own address

  GET                     `/api/outreach`                      List outreach history

  PATCH                   `/api/outreach/{id}`                 Update manual status
  ------------------------------------------------------------------------------------

All user-specific endpoints must derive the user identity from the
authenticated token, not trust a user ID supplied by the browser.

## 9. Security and operational considerations

-   Use HTTPS for deployed traffic.
-   Restrict CORS to the deployed frontend origin.
-   Hash passwords and validate JWTs.
-   Store secrets in hosting-provider environment variables.
-   Validate and limit uploaded files.
-   Keep CV files private and avoid exposing extracted text in logs.
-   Add request timeouts and graceful error responses for AI calls.
-   Do not expose Ollama directly to the public internet.
-   Restrict the test-send endpoint to the authenticated user's own
    email address.
-   Apply pagination and database indexes.
-   Use Flyway migrations.
-   Include health checks and structured logs without personal data.

## 10. Deployment plan

1.  Create a PostgreSQL database and configure the backend connection
    through environment variables.
2.  Deploy the Spring Boot application to a Java-capable host.
3.  Configure JWT, CORS, database, and email settings on the backend
    host.
4.  Set the frontend API base URL to the deployed backend URL.
5.  Deploy the React/Vite frontend to Vercel.
6.  Configure the deployed AI mode as `template` unless a cloud
    Ollama/model server is genuinely available.
7.  Test registration, profile save, founder discovery, ranking, draft
    generation, editing, and tracking from the public frontend.
8.  Test the test-email flow only if SMTP is configured; otherwise
    explain the limitation.
9.  Add a README with local setup and a clear distinction between local
    Ollama mode and deployed template mode.

## 11. Suggested repository structure

``` text
outreach-ai/
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── hooks/
├── backend/
│   └── src/main/java/com/outreachai/
│       ├── config/
│       ├── security/
│       ├── controller/
│       ├── dto/
│       ├── entity/
│       ├── repository/
│       ├── service/
│       │   ├── ai/
│       │   ├── resume/
│       │   ├── matching/
│       │   └── outreach/
│       └── exception/
├── dataset/
│   └── indian-startups.csv
├── docs/
│   ├── requirements.md
│   ├── database-design.md
│   └── architecture.md
├── README.md
└── .gitignore
```

## 12. Architecture decisions and trade-offs

  -----------------------------------------------------------------------
  Decision                Reason                  Trade-off
  ----------------------- ----------------------- -----------------------
  Modular monolith        Fast to build and       Less independent
                          explain                 scaling than
                                                  microservices

  PostgreSQL              Relational data and     Requires
                          constraints suit this   schema/migration
                          domain                  management

  Java matching algorithm Explainable,            Less semantic than
                          predictable,            advanced embedding
                          inexpensive             search

  Ollama locally          Demonstrates open-model Local AI is unavailable
                          integration without a   to cloud users unless
                          paid inference API      hosted separately

  Template fallback       Keeps deployed workflow Drafts are less
                          usable                  linguistically flexible

  Small curated dataset   Prioritizes quality and Coverage is limited
                          provenance              

  User review before      Reduces inaccurate or   Adds a manual step
  sending                 inappropriate outreach  
  -----------------------------------------------------------------------

## 13. Future improvements

If the product grows beyond the assignment: - Add semantic
search/embeddings for better company-to-profile matching. - Add data
refresh workflows and source-quality scoring. - Add deduplication and
change history for startup/founder records. - Add a secured hosted
inference service with cost and latency monitoring. - Add analytics for
recommendation quality and user outcomes. - Add explicit consent,
suppression lists, rate limits, and compliance controls before any real
outreach capability is introduced.
