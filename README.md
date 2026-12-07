# OutreachAI

OutreachAI is a full-stack application that helps a user discover relevant Indian startup founders, understand why they are a good match, prepare a fact-grounded cold-email draft, and track outreach activity.

The application is built around a transparent workflow:

**Create a profile -> Discover ranked founders -> Review sources and reasons -> Generate a draft -> Test-send it to yourself -> Track status**

> **Privacy and safety:** OutreachAI does not send emails to founders. Test emails are sent only to the signed-in user's address. Public founder and startup facts are sourced, but generated content never invents unsupported claims. No paid AI service or mandatory API key is required.

## Features

| Area | Functionality |
| --- | --- |
| Authentication | Register and sign in with a name, email and password. JWT authentication is used for protected API requests. |
| Profile management | Add or edit education, skills, work experience, interests and preferred locations. |
| CV upload | Upload a PDF up to 5 MB. PDF text is extracted in memory with Apache PDFBox; the CV file itself is not stored. |
| Extracted-fact review | Review resume-derived skills and profile information before saving it. User-confirmed facts are the source for matching and drafts. |
| Founder discovery | Browse and filter a curated dataset of Indian startup founders by industry, location and minimum match score. Results are paginated. |
| Explainable matching | Rank founders using documented, deterministic weighted scoring. Each result includes a score and human-readable reasons. |
| Founder detail | View founder role, startup description, location, stage, website, LinkedIn profile and source links. |
| Email drafts | Generate a concise template-based draft from confirmed user facts and sourced founder/company facts. Edit and save the subject and body. |
| Test email | Optionally send the saved draft to the signed-in user's own email address through Brevo SMTP. |
| Outreach tracker | Record and view statuses such as Draft, Test Sent, Contacted, Replied and Archived. |
| Provenance | Preserve startup and founder source URLs and access dates; founder email status remains UNKNOWN unless it has a documented verification process. |

## Technology

- **Frontend:** React 18, Vite 6, Tailwind CSS 4
- **Backend:** Java 21, Spring Boot 3.5
- **API:** Spring Web REST controllers with Bean Validation
- **Security:** Spring Security and JWT
- **Database:** PostgreSQL with Spring Data JPA
- **Schema management:** Flyway database migrations
- **Resume processing:** Apache PDFBox
- **Email:** Spring Mail using optional Brevo SMTP
- **Testing:** Maven, Spring Boot tests and Testcontainers PostgreSQL

## Project structure

```text
OutreachAI/
|-- frontend/
|   |-- src/
|   |   |-- pages/       # Auth, profile, discovery, draft and tracker screens
|   |   |-- api.js       # API client and session storage
|   |   |-- App.jsx      # Application routes and navigation
|   |   `-- ui.jsx       # Shared interface components
|   `-- vite.config.js   # Local /api proxy configuration
|-- backend/
|   `-- src/
|       |-- main/java/com/outreachai/
|       |   |-- controller/
|       |   |-- service/
|       |   |-- dto/
|       |   |-- entity/
|       |   |-- repository/
|       |   `-- security/
|       `-- main/resources/
|           |-- application.yml
|           |-- db/migration/
|           `-- dataset/indian-startups.csv
`-- docs/
    |-- requirements.md
    |-- architecture.md
    |-- database-design.md
    `-- matching.md
```

## Prerequisites

Install the following before running the project:

- Java **21** or newer
- Maven **3.9+**
- Node.js **20+** and npm
- PostgreSQL database access
- Docker, only for running the Testcontainers-backed test suite

For local development, a PostgreSQL provider such as [Neon](https://neon.tech) can be used. Use the direct database host, not a pooled host, because Flyway requires stable migration locking.

## Local setup

### 1. Configure the backend

```powershell
cd backend
Copy-Item .env.example .env
```

Set these required values in `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `DB_URL` | PostgreSQL JDBC URL, for example `jdbc:postgresql://host/database?sslmode=require` |
| `DB_USER` | PostgreSQL username |
| `DB_PASSWORD` | PostgreSQL password |
| `JWT_SECRET` | Signing secret of at least 32 characters |

Generate a JWT secret with OpenSSL:

```powershell
openssl rand -base64 48
```

Optional backend settings:

| Variable | Purpose |
| --- | --- |
| `CORS_ORIGIN` | Deployed frontend origin; defaults to `http://localhost:5173` |
| `MAIL_HOST` | SMTP host |
| `MAIL_PORT` | SMTP port, usually `587` |
| `MAIL_USERNAME` | SMTP account login |
| `MAIL_PASSWORD` | SMTP account password or API key |
| `MAIL_FROM` | Sender address verified with the SMTP provider |

The Brevo SMTP values are optional. If they are not configured, registration and normal application features still work, and test-send clearly reports that email is unavailable.

### 2. Start the backend

```powershell
cd backend
mvn spring-boot:run
```

The backend starts at `http://localhost:8080`. On startup, Flyway creates or validates the schema and the startup dataset is seeded from `backend/src/main/resources/dataset/indian-startups.csv`.

Useful backend endpoint:

- `http://localhost:8080/actuator/health`

### 3. Start the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In local development, Vite proxies `/api` requests to `http://localhost:8080`, so `CORS_ORIGIN` is only needed for a separately hosted deployment.

## Environment variables reference

### Backend

Copy `backend/.env.example` to `backend/.env`. The file is ignored by Git and must not be committed.

### Frontend

Local development does not require a frontend environment file. For separate frontend and backend deployments, copy `frontend/.env.example` and set:

```text
VITE_API_URL=https://your-backend-host.example
```

The frontend appends API paths such as `/api/auth/login` to this base URL.

## API overview

All application endpoints are prefixed with `/api`.

| Module | Methods and purpose |
| --- | --- |
| `/api/auth` | Register and log in users |
| `/api/profile` | Read and update the signed-in user's profile |
| `/api/resumes` | Upload a PDF and return extracted profile suggestions |
| `/api/founders` | Read founder details and paginated ranked recommendations |
| `/api/drafts` | Create, list, read, update and test-send email drafts |
| `/api/outreach` | Read outreach events and record status updates |

Protected resources enforce ownership; a user cannot access another user's profile, resume suggestions or drafts.

## Matching methodology

Founder ranking uses five transparent components:

| Component | Default weight |
| --- | --- |
| Skills/domain relevance | 35% |
| Industry interest | 25% |
| Education relevance | 15% |
| Experience relevance | 15% |
| Location preference | 10% |

The final score is the weighted sum of 0--100 component scores. Weights are heuristics, not a measure of a candidate's worth, and matching details are returned with every result. The complete rules and limitations are documented in [`docs/matching.md`](docs/matching.md).

## Dataset and provenance

The seed dataset is stored in [`backend/src/main/resources/dataset/indian-startups.csv`](backend/src/main/resources/dataset/indian-startups.csv). Records include startup and founder data plus source URLs and collection dates.

- Only public sources are used.
- Missing facts remain unknown rather than being guessed.
- Founder email addresses are not fabricated.
- Email status must be explicitly `UNKNOWN`, `UNVERIFIED`, `VERIFIED` or `INVALID`.
- Startup and founder source links are displayed in the application.

## Testing

Run the backend test suite from the repository root:

```powershell
cd backend
mvn test
```

The tests use a throwaway PostgreSQL container through Testcontainers. Docker must be running. The tests do not modify the PostgreSQL database configured in `backend/.env`.

Build the frontend:

```powershell
cd frontend
npm run build
```

## Production deployment

### PostgreSQL

Create a PostgreSQL database and configure `DB_URL`, `DB_USER` and `DB_PASSWORD` on the backend host. A free-tier provider such as Neon is suitable for demos.

### Backend

Deploy `backend` to a Java-capable host such as Render. Configure all required environment variables and set:

- `CORS_ORIGIN` to the exact deployed frontend origin
- `JWT_SECRET` to a strong, persistent secret
- optional Brevo mail variables for test-send support
- HTTPS for public deployments

The backend health endpoint is `/actuator/health`.

### Frontend

Deploy `frontend` to Vercel, Netlify or another static host. Set:

```text
VITE_API_URL=https://your-backend-host.example
```

Build the frontend with `npm run build`. Redeploy after changing `VITE_API_URL` because Vite embeds the value at build time.

## Known limitations

- This is an assignment/demo application, not a large-scale email campaign platform.
- The matching algorithm uses exact and significant-word overlap; it does not use embeddings or an LLM.
- Resume extraction is imperfect and must be reviewed by the user.
- LLM/Ollama integration is not required or configured as a mandatory dependency.
- The optional test-email feature requires SMTP configuration and a sender approved by the provider.
- Manual outreach statuses are tracked by the user; the app does not contact real founders or verify a real outreach response.
- Cloud-hosted free tiers may sleep or impose database and email limits.

## Documentation

- [`docs/requirements.md`](docs/requirements.md) - product scope and acceptance requirements
- [`docs/architecture.md`](docs/architecture.md) - system design and deployment architecture
- [`docs/database-design.md`](docs/database-design.md) - entities and database relationships
- [`docs/matching.md`](docs/matching.md) - ranking formulas and algorithm limitations
