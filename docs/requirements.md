# Product Requirements --- OutreachAI

**Project:** OutreachAI (working name)\
**Purpose:** Build a cold-emailing tool focused on Indian startups,
inspired by the workflow described in the Proofr assignment.\
**Document status:** MVP requirements\
**Scope note:** This is an implementation plan derived from the
assignment brief. Features not explicitly required by the brief are
marked as proposed MVP enhancements.

## 1. Problem statement

A person looking for opportunities at Indian startups often has to
identify relevant companies, find the right founder or contact,
understand why the company is relevant, and write an individual outreach
email. OutreachAI brings these steps into one workflow.

A user provides their background through a profile or CV. The system
extracts useful facts, recommends relevant founders from a curated
Indian-startup dataset, explains the match, and helps the user prepare
and track personalized outreach.

## 2. Goals

1.  Let a user provide and maintain their professional background.
2.  Build and use an original, sourced dataset of Indian startups and
    founders.
3.  Recommend relevant founders using transparent matching logic.
4.  Generate editable, fact-grounded cold-email drafts.
5.  Let the user send a test email to themselves.
6.  Track outreach activity and outcomes.
7.  Keep the MVP inexpensive and explain its technical trade-offs.

## 3. Out of scope for the assignment MVP

-   Sending emails to real founders. The assignment says not to do this;
    test sending to the user's own address is sufficient.
-   Scraping websites in violation of their terms or access rules.
-   Fabricating founder names, contact details, experience, or email
    addresses.
-   Building a large-scale commercial email platform.
-   Paid AI APIs or mandatory paid API keys.
-   Microservices, payment processing, or complex campaign automation.

## 4. Primary user and system actors

### User

-   Creates an account and signs in.
-   Adds profile details or uploads a CV.
-   Reviews and corrects extracted information.
-   Discovers and filters recommended founders.
-   Views founder and startup information.
-   Generates, edits, saves, and test-sends email drafts.
-   Tracks outreach status.

### System

-   Validates and extracts resume text.
-   Converts supplied background into structured profile fields.
-   Retrieves startups and founders from the local database.
-   Calculates match scores and reasons.
-   Generates draft email content.
-   Stores drafts and outreach events.

## 5. Core user journey

1.  User registers or signs in.
2.  User enters background details or uploads a PDF CV.
3.  Backend extracts text from the PDF.
4.  The system proposes structured fields such as education, skills,
    experience, and interests.
5.  User reviews and confirms or edits those fields.
6.  User opens Discover.
7.  Backend ranks founders from the curated dataset and returns scores
    with explanations.
8.  User opens a founder profile.
9.  User generates a personalized email draft.
10. User reviews and edits the draft.
11. User may send a test email to their own verified address; no real
    founder email is contacted during the assignment.
12. User records or updates the outreach status.

## 6. Functional requirements

  -------------------------------------------------------------------------------
  ID                Requirement       Priority          Acceptance criteria
  ----------------- ----------------- ----------------- -------------------------
  FR-01             User registration Must              A user can register, log
                    and login                           in, and access only their
                                                        own profile and drafts.

  FR-02             Profile           Must              User can add and edit
                    management                          education, skills,
                                                        experience, interests,
                                                        and preferences.

  FR-03             CV upload         Must              User can upload a PDF
                                                        within a configured size
                                                        limit; invalid file types
                                                        are rejected.

  FR-04             Resume text       Must              Backend extracts readable
                    extraction                          text from a valid PDF and
                                                        returns a useful error
                                                        for unreadable files.

  FR-05             Profile           Should            System proposes
                    extraction                          structured profile facts
                                                        from extracted text; user
                                                        must review and confirm
                                                        them.

  FR-06             Startup dataset   Must              Application stores
                                                        sourced Indian startup
                                                        records with source URLs
                                                        and data provenance.

  FR-07             Founder dataset   Must              Founder records are
                                                        linked to startups and
                                                        distinguish verified,
                                                        unverified, and unknown
                                                        contact details.

  FR-08             Founder discovery Must              User can retrieve
                                                        relevant founders from
                                                        the stored dataset.

  FR-09             Matching and      Must              Results are ranked using
                    ranking                             documented, deterministic
                                                        criteria and include
                                                        match explanations.

  FR-10             Founder detail    Must              User can view available
                                                        founder and startup facts
                                                        and their source
                                                        references.

  FR-11             Email draft       Must              User can generate a draft
                    generation                          based only on confirmed
                                                        user facts and sourced
                                                        founder/company facts.

  FR-12             Email editing     Must              User can edit and save
                                                        the subject and body
                                                        before any test send.

  FR-13             Test email        Must              User can send a test
                                                        email only to their own
                                                        configured address;
                                                        real-founder sending is
                                                        disabled for the
                                                        assignment.

  FR-14             Outreach tracking Must              User can record statuses
                                                        such as Draft, Test Sent,
                                                        Contacted (manual record
                                                        only), Replied, and
                                                        Archived.

  FR-15             Data provenance   Must              Startup/founder records
                                                        include source URLs and
                                                        collection/verification
                                                        notes where available.

  FR-16             CSV import        Should            Maintainer can import a
                                                        validated startup/founder
                                                        CSV without creating
                                                        duplicate records.

  FR-17             Search and        Should            User can filter by
                    filters                             industry, location,
                                                        stage, and match score.
  -------------------------------------------------------------------------------

## 7. Matching requirements

The first version should use deterministic weighted scoring rather than
asking an LLM to decide the ranking. Proposed initial weights:

  Dimension                     Weight
  ------------------------- ----------
  Skills/domain relevance          35%
  Industry interest                25%
  Education relevance              15%
  Experience relevance             15%
  Location preference              10%
  **Total**                   **100%**

Each dimension should produce a normalized score from 0 to 100. The
overall score is the weighted sum. Weights are configurable and should
be documented as an initial heuristic, not an objective measure of a
person's suitability.

The response should include human-readable reasons, for example: - "Your
Java and Spring Boot skills align with the company's backend engineering
focus." - "The startup operates in an industry you selected."

Do not infer a personal connection unless the dataset contains evidence
for it.

## 8. Email generation requirements

-   Use confirmed user profile fields and sourced company/founder facts.
-   Do not invent shared history, mutual contacts, achievements, hiring
    intent, or founder interests.
-   If information is missing, use a neutral sentence or omit it.
-   Keep the draft concise and editable.
-   Store the generated draft and the facts used to create it, where
    practical.
-   Provide a deterministic template fallback if the local AI service is
    unavailable.
-   Require user review before test sending.

## 9. Non-functional requirements

### Security and privacy

-   Hash passwords using a modern password-hashing mechanism; never
    store plaintext passwords.
-   Keep secrets in environment variables, not source control.
-   Validate file type and size; do not trust only the filename
    extension.
-   Restrict profile, resume, and draft access to the owning user.
-   Avoid logging resume contents, passwords, tokens, or email
    credentials.
-   Use HTTPS in deployed environments.

### Reliability

-   Core discovery, matching, editing, and tracking must work without an
    AI model.
-   AI calls should have timeouts and graceful error handling.
-   External service failure must not lose saved drafts or profile data.

### Performance

-   Paginate founder discovery results.
-   Index commonly filtered columns and foreign keys.
-   Avoid loading the full startup/founder dataset for every request.

### Usability

-   Show loading, empty, and error states.
-   Let users correct extracted resume information.
-   Explain why a founder was recommended.
-   Make the email review step explicit.

## 10. Data requirements and quality rules

Minimum startup fields: - Name - Website or public company page -
Industry/category - Short description - Location, if known - Stage, if
known - Source URL - Date collected

Minimum founder fields: - Name - Startup relationship - Role, if known -
Public professional profile URL, if available - Email, only if sourced -
Email verification status - Source URL and verification date

Use explicit values such as `UNKNOWN` rather than guessing. Preserve
source and verification status for every contact detail. Follow the
terms and permitted access methods of each source.

## 11. MVP acceptance walkthrough

The MVP is considered demonstrable when a reviewer can:

1.  Register and sign in.
2.  Enter profile details or upload a PDF CV.
3.  Review and save extracted/entered profile information.
4.  Browse a real, sourced sample of Indian startups and founders.
5.  See ranked founder results with understandable reasons.
6.  Open a founder profile.
7.  Generate and edit a personalized email.
8.  Send a test email to the user's own address, or see a clearly
    explained configuration limitation.
9.  Update and view outreach status.
10. Read the README and methodology document to understand data sources,
    costs, limitations, and architecture.

## 12. Assumptions and open decisions

-   Initial dataset size is intentionally small (for example, 30--50
    startups) so accuracy and provenance can be demonstrated.
-   Public data availability varies; some founder email fields will
    remain unknown.
-   Resume extraction may be imperfect; user confirmation is required.
-   AI model availability depends on where the model is hosted. The
    application must not assume a developer's laptop is reachable from
    the deployed backend.
-   Actual email discovery and verification costs must be researched and
    reported with the chosen providers and date; do not invent a cost
    estimate.
