# PlacementIQ — Development Roadmap

**Tagline:** *From Learning to Earning.*  
**Repository:** `PlaceX` (`main` branch)

This roadmap outlines the phased delivery plan for PlacementIQ from repository foundation through production release. Each phase ends with explicit verification gates before proceeding.

---

## Phase 0 — Repository Foundation & Architecture *(Current)*

**Objective:** Establish a clean, secure, well-documented monorepo skeleton before writing feature code.

- [x] Inspect existing `PlaceX` repository, Git remote, branch (`main`), and local Node/npm/Git tools
- [x] Create directory layout (`frontend/`, `backend/`, `extension/`, `docs/`)
- [x] Configure `.gitignore` (secrets, `node_modules`, build artifacts, extension packages)
- [x] Create `.env.example` templates for `frontend`, `backend`, and `extension`
- [x] Document system architecture (`docs/ARCHITECTURE.md`) and development roadmap (`docs/ROADMAP.md`)
- [ ] **Gate:** User review and approval of Phase 0 deliverables

---

## Phase 1 — Toolchain Bootstrap, Auth & Database Baseline

**Objective:** Turn the skeleton into runnable, type-checked, connected baseline services.

1. **Workspace & Package Setup:**
   - Install dependencies in `frontend/` and `backend/`.
   - Add ESLint + Prettier + TypeScript verification scripts.
2. **Backend Bootstrap (`backend/`):**
   - Implement strict env validation (`config/env.ts`).
   - Implement Express app with `helmet`, `cors`, rate limiting, error handler, and `GET /api/v1/health`.
   - Implement `requireAuth` middleware using Supabase JWT verification.
3. **Frontend Bootstrap (`frontend/`):**
   - Add Vite config, `index.html`, base router, and Supabase client initialization.
   - Implement Sign Up / Sign In / Protected Route shell connected to Supabase Auth.
4. **Supabase Setup:**
   - Provision Supabase project (with user credentials) and configure Auth providers.
   - Author initial SQL migration (`profiles`, `skills`, `student_skills`, `resumes`, `jobs`, `applications`) with RLS policies.
   - Provision private `resumes` storage bucket and access policies.
5. **Gate:** Typecheck and build pass for both `frontend` and `backend`; authenticated user can sign in and hit a protected `/api/v1/me` endpoint.

---

## Phase 2 — Student Profile, Resume Vault & Readiness Core

**Objective:** Deliver the core student onboarding, profile management, and resume storage experience.

1. **Student Profile & Skills:**
   - CRUD endpoints and UI for academic profile, target roles, and skill inventory.
2. **Resume Vault:**
   - Backend signed URL endpoints for PDF upload/download in Supabase Storage (`resumes` bucket).
   - Resume version management UI (upload, preview, set primary resume, tag target role).
3. **Placement Readiness Engine (v1):**
   - Deterministic scoring rubric evaluating profile completeness, core skill coverage, project/resume readiness, and target-role benchmarks.
   - Dashboard visualization showing readiness score and prioritized next actions.
4. **Gate:** End-to-end tests covering profile CRUD, signed resume upload/download, and readiness score calculation.

---

## Phase 3 — Job Intelligence & Application Pipeline

**Objective:** Enable students to track applications and evaluate job-description fit.

1. **Job Capture & Parsing API:**
   - `POST /api/v1/jobs` endpoint accepting structured/raw job postings and extracting normalized skill requirements.
   - Match analysis service comparing student skills & resume keywords against job requirements.
2. **Application Tracker:**
   - Pipeline board and table views (`Saved` -> `Applied` -> `OA` -> `Interview` -> `Offer` / `Rejected`).
   - Link specific resume versions, interview dates, and reflection notes to each application.
3. **Analytics Overview:**
   - Conversion funnel metrics (application-to-interview rate, skill gaps across target roles).
4. **Gate:** Integration tests for job match scoring and application status transitions.

---

## Phase 4 — Chrome Extension (Manifest V3) Companion

**Objective:** Bring PlacementIQ directly to the browser where students discover and apply for jobs.

1. **MV3 Build & Manifest:**
   - Configure Vite MV3 build pipeline outputting to `extension/dist/`.
   - Define `manifest.json` with least-privilege permissions (`activeTab`, `storage`, `scripting`).
2. **Auth Sync & Service Worker:**
   - Implement background service worker for secure session storage and authenticated API requests.
   - Connect login handoff from PlacementIQ Web App (`externally_connectable` or PKCE flow).
3. **Content Scripts & Popup UI:**
   - Implement modular extractors for major job boards and ATS platforms.
   - Build popup UI to preview match score, highlight missing skills, pick a resume, and save/track the job in one click.
4. **Gate:** Manual QA in Chrome Developer Mode across sample job listings; verify zero CSP violations and clean token expiration handling.

---

## Phase 5 — Hardening, Testing & Production Release

**Objective:** Ensure reliability, security, and deployment readiness.

1. **Security & RLS Audit:**
   - Verify RLS isolation across multiple test accounts (ensure zero cross-tenant data leakage).
   - Audit CORS, rate limits, file upload MIME/size restrictions, and extension permissions.
2. **Automated CI Pipeline:**
   - Add GitHub Actions workflow for lint, typecheck, unit/integration tests, and production builds (`frontend`, `backend`, `extension`).
3. **Production Deployment:**
   - Deploy backend API and frontend SPA; verify production environment variables and Supabase migrations.
   - Package Chrome Extension for Chrome Web Store review.
4. **Gate:** All CI checks green, production smoke tests passing, and release checklist signed off.
