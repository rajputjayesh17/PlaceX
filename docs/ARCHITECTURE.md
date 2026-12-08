# PlacementIQ — System Architecture Document

**Tagline:** *From Learning to Earning.*  
**Repository:** `PlaceX`  
**Status:** Phase 0 — Architecture Specification  

---

## 1. Executive Summary

PlacementIQ is a full-stack student placement intelligence platform designed to bridge academic preparation and career outcomes. It unifies:

1. **Web Platform (`frontend/`):** Student dashboard for placement readiness, skill gap tracking, resume versioning, and application pipeline management.
2. **Backend API (`backend/`):** Express + TypeScript service layer handling validated business workflows, readiness/match scoring, signed storage URLs, and integration endpoints.
3. **Data, Auth & Storage (`Supabase`):** Managed PostgreSQL with Row-Level Security (RLS), JWT-based authentication, and private object storage for resumes and portfolio artifacts.
4. **Browser Companion (`extension/`):** Chrome Extension (Manifest V3) allowing students to capture job descriptions from portals/ATS pages and check alignment against their PlacementIQ profile in real time.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["User Clients"]
        FE["Web App (React + TS + Vite)"]
        EXT["Chrome Extension (Manifest V3)"]
    end

    subgraph API["Application Server"]
        BE["Node.js + Express + TypeScript API"]
    end

    subgraph Supa["Supabase Platform"]
        AUTH["Supabase Auth (JWT / OAuth / Email)"]
        PG["PostgreSQL + RLS Policies"]
        STORE["Supabase Storage (Resumes & Artifacts)"]
    end

    FE -->|"Sign-in / Session"| AUTH
    FE -->|"HTTPS + Bearer JWT"| BE
    EXT -->|"Session Relay / Active Tab Capture"| FE
    EXT -->|"HTTPS + Bearer JWT"| BE
    BE -->|"Verify JWT"| AUTH
    BE -->|"Parameterized Queries / Admin Ops"| PG
    BE -->|"Signed Upload & Download URLs"| STORE
    FE -->|"Direct Signed Upload / Download"| STORE
```

---

## 3. Component Architectures

### 3.1 Frontend (`frontend/`) — React + TypeScript + Vite

**Responsibilities:**
- Render student placement workflows with strong TypeScript contracts.
- Manage client authentication session via `@supabase/supabase-js`.
- Communicate with the Express backend over REST (`/api/v1/*`) using bearer access tokens.
- Upload/preview resume files directly via backend-issued Supabase Storage signed URLs.

**Module Layout:**
- `src/pages/`: Route-level containers (Landing/Auth, Dashboard, Readiness Profile, Resume Vault, Applications Tracker, Job Intelligence).
- `src/components/`: Presentational and layout primitives (navigation shell, tables, cards, modals, status badges).
- `src/hooks/`: Reusable stateful hooks (auth session state, debounced search, API query wrappers).
- `src/services/`: Typed API client layer (`fetch`/HTTP wrapper with automatic bearer token injection and normalized error parsing).
- `src/lib/`: Supabase client singleton, strict `import.meta.env` config loader, formatting utilities.
- `src/types/`: Shared TypeScript interfaces mirroring backend API DTOs.

**Design Principles:**
- Strict TypeScript (`strict: true`, `noUnusedLocals`, `noUnusedParameters`).
- Only `VITE_*` public variables exposed to browser bundles (never `SUPABASE_SERVICE_ROLE_KEY`).

---

### 3.2 Backend (`backend/`) — Node.js + Express + TypeScript

**Responsibilities:**
- Expose versioned REST API under `/api/v1`.
- Enforce authentication by validating Supabase-issued JWTs on protected routes.
- Validate all incoming payloads, params, and query strings with `zod`.
- Encapsulate domain logic (readiness score computation, skill-to-JD matching, application state transitions) in testable service modules.
- Issue short-lived Supabase Storage signed URLs for secure resume upload and retrieval.

**Layered Architecture:**
1. **Routes (`src/routes/`):** Map HTTP endpoints to middleware chains and controllers.
2. **Middleware (`src/middleware/`):**
   - `helmet` security headers & strict `cors` allowlist (`CORS_ALLOWED_ORIGINS` + configured extension origin).
   - Rate limiter (`RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`).
   - `requireAuth`: extracts `Authorization: Bearer <jwt>`, verifies token against Supabase Auth/JWT secret, attaches `req.user` (`id`, `email`, `role`).
   - `validateRequest`: schema validation via Zod returning structured `400` errors.
   - Global `errorHandler`: maps domain/validation errors to consistent JSON responses without leaking stack traces in production.
3. **Controllers (`src/controllers/`):** Parse validated input, call services, format HTTP status + JSON envelope.
4. **Services (`src/services/`):** Pure business logic and Supabase client calls.
5. **Config (`src/config/`):** Fail-fast environment schema validation at startup (`dotenv` + `zod`).

**Standard API Response Envelope:**
```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid"
  }
}
```

---

### 3.3 Supabase — PostgreSQL, Authentication & Storage

#### Database (PostgreSQL + RLS)
All user-owned tables enforce **Row-Level Security (RLS)** so `auth.uid() = user_id` is enforced at the database layer as defense in depth.

**Planned Core Domain Tables:**
- `profiles`: Student academic details (university, degree, branch, graduation year, target roles, readiness summary).
- `skills`: Normalized skill catalog + `student_skills` join table (proficiency level, verified/source).
- `resumes`: Metadata for uploaded resumes (title, version, target role, storage object path, parsed skill tags, active flag).
- `jobs`: Captured or saved job postings (title, company, location, source URL, external job ID, raw/structured description, extracted skills).
- `applications`: Student job application pipeline (`saved`, `applied`, `oa`, `interview`, `offer`, `rejected`, notes, applied date, linked `resume_id`).
- `readiness_snapshots`: Historical readiness/match scores for trend tracking over time.

Migrations are stored sequentially in `backend/supabase/migrations/` and tracked in Git.

#### Authentication (Supabase Auth)
- Supports Email/Password and OAuth providers (e.g., Google / GitHub) configured in Supabase Dashboard.
- Issues short-lived JWT access tokens + refresh tokens.
- Both Web App and Chrome Extension authenticate as the same Supabase user identity.

#### Storage (Supabase Storage)
- Private bucket (`resumes`) with path convention `{user_id}/{resume_id}/{filename}.pdf`.
- Bucket is **private** (no public anonymous reads).
- Access occurs exclusively through short-lived signed URLs generated after verifying ownership.

---

### 3.4 Chrome Extension (`extension/`) — Manifest V3

**Responsibilities:**
- Let students capture a job posting with one click while browsing job boards or company career pages.
- Display a quick PlacementIQ match preview and allow saving directly into the student's application tracker.

**Manifest V3 Architecture:**
- `manifest.json` (`manifest_version: 3`):
  - **Least-privilege permissions:** `activeTab`, `storage`, `scripting` (avoiding broad `<all_urls>` host permissions unless explicitly required and scoped).
  - `background.service_worker`: Event-driven service worker handling token storage (`chrome.storage.local`), refresh coordination, and authenticated API calls to `backend`.
  - `content` scripts: On-demand or host-scoped DOM parsers extracting job title, company, URL, and job description text safely (no `eval`, strict CSP).
  - `popup` UI: Lightweight interface to trigger job capture, inspect matched/missing skills, select resume version, and save to PlacementIQ.

**Authentication Handoff Strategy:**
- User signs in via the PlacementIQ Web App (`frontend`).
- With user consent, the web app establishes/hands off a scoped session or extension auth bridge to `chrome.storage.local` via `externally_connectable` (restricted strictly to the deployed PlacementIQ web origin and `http://localhost:5173` in development) or an explicit OAuth PKCE flow (`chrome.identity.launchWebAuthFlow`).
- The service worker never stores Supabase `service_role` keys; it operates strictly with user-scoped JWTs.

---

## 4. Environment & Secrets Strategy

- **Never commit secrets:** `.gitignore` blocks `.env`, `.env.*` (except `!.env.example`), `*.pem`, `*.key`, and credential files.
- **Per-package `.env.example`:**
  - `frontend/.env.example`: Public Supabase URL, Anon Key, and Backend API URL.
  - `backend/.env.example`: Server port, CORS origins, Supabase URL, Anon Key, Service Role Key (backend-only), JWT Secret, Storage bucket name, rate-limit thresholds.
  - `extension/.env.example`: Build-time public Web App URL, Backend API URL, and Supabase URL/Anon Key.
- **Privilege Boundary:** `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_JWT_SECRET` exist **only** in the backend environment.

---

## 5. Security & Operational Considerations

- **Transport:** HTTPS enforced in all non-local environments.
- **Input & Output Hygiene:** Zod schema validation on all API boundaries; React escaping on UI rendering; sanitized job description storage to prevent XSS in web or extension views.
- **CORS:** Explicit allowlist in `backend` for the frontend domain and Chrome Extension origin (`chrome-extension://<extension-id>`).
- **Observability:** Structured JSON logging with request IDs, excluding PII and authorization headers.
- **Deployment Targets (Planned):**
  - `frontend/`: Static SPA hosting (Vercel / Cloudflare Pages / Netlify).
  - `backend/`: Containerized or managed Node.js host (Render / Railway / Fly.io / Cloud Run).
  - `supabase/`: Managed Supabase cloud project.
  - `extension/`: Packed MV3 bundle distributed via Chrome Web Store.
