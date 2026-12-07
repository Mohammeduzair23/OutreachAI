# OutreachAI

A cold-emailing tool for people who want to work at Indian startups (built for the Proofr assignment, with mpped.com as the reference flow).
Add your background → get a ranked list of founders with reasons → review a personalised draft → test-send it to yourself → track outreach.

**Nothing is ever sent to founders.** Test sends go only to the signed-in user's own address. No API keys or paid AI services are needed.

## What it does
| Screen | What happens |
|---|---|
| Sign in / register | JWT auth; each user only sees their own profile, drafts and outreach |
| My profile | Fill in education, skills, experience, interests, locations, or upload a PDF CV (text is extracted in memory, the file is not stored). You confirm every extracted fact |
| Discover | Founders ranked by a transparent weighted score with the reasons shown (see `docs/matching.md`) |
| Founder view | Founder role, startup details and the source links behind every fact |
| Draft | Template-built email using only facts you confirmed; edit, save, send a test to yourself |
| Tracker | Drafted / test sent / contacted / replied / archived |

## Stack
Java 21 + Spring Boot 3.5 (REST, JPA, Flyway, JWT) · PostgreSQL (Neon free tier) · React 18 + Vite + Tailwind 4 · Brevo SMTP (optional, test email only) · Testcontainers for tests.

## Run locally
Prerequisites: Java 21, Maven, Node 20+, a PostgreSQL database (a free [Neon](https://neon.tech) project works; use the direct host, not `-pooler`).

```bash
# 1. Backend
cd backend
cp .env.example .env          # fill DB_URL, DB_USER, DB_PASSWORD, JWT_SECRET (openssl rand -base64 48)
mvn spring-boot:run           # Flyway creates the schema; the dataset CSV seeds on startup (port 8080)

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173, /api is proxied to :8080
```
Test email is optional: set `MAIL_*` in `backend/.env` (Brevo SMTP). Without it the app works and test-send says it is not configured.

Tests: `cd backend && mvn test` (needs Docker, runs against a throwaway Postgres container, never your real database).

## Deploy (all free tiers)
- Database: Neon. Backend: any Java host (e.g. Render) with the env vars from `.env.example`. Frontend: Vercel/Netlify with `VITE_API_URL=<backend url>`; set the backend's `CORS_ORIGIN` to the frontend URL.

## Dataset
`backend/src/main/resources/dataset/indian-startups.csv`: one row per founder, each with a startup source URL, a founder source URL and an access date. Only public pages were used, nothing was scraped, and no emails are stored: every founder stays `email_status = UNKNOWN` until verified (method in the methodology doc).

## Docs
`docs/requirements.md` · `docs/architecture.md` · `docs/database-design.md` · `docs/matching.md`
