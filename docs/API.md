# PlacementIQ / PlaceX — Backend REST API Reference

Base URL: `http://localhost:4000`  
Versioned API Prefix: `/api/v1`  

All endpoints return a consistent JSON envelope:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid"
  }
}
```

Error responses use:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": {},
    "requestId": "uuid"
  }
}
```

---

## 1. System Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & Supabase connectivity status (`ok` when live Supabase is reachable; `degraded` if `.env` credentials are missing or unreachable) |
| `GET` | `/api/v1/health` | Public | Alias of `/api/health` |

---

## 2. Authentication & Session (`/api/v1/auth`)

Rate-limited (`AUTH_RATE_LIMIT_MAX_REQUESTS` per window). Backed by Supabase Auth.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a new student account (`role` forced to `student`) |
| `POST` | `/api/v1/auth/login` | Public | Sign in with email & password via Supabase Auth |
| `POST` | `/api/v1/auth/refresh` | Public | Exchange refresh token for a new access token |
| `POST` | `/api/v1/auth/forgot-password` | Public | Trigger Supabase Auth password recovery email |
| `POST` | `/api/v1/auth/logout` | Bearer JWT | Sign out active Supabase session & write `audit_logs` |
| `POST` | `/api/v1/auth/update-password` | Bearer JWT | Update authenticated user password |
| `GET` | `/api/v1/auth/session` | Bearer JWT | Return verified `{ id, email, role }` |

---

## 3. Profile & Portfolio (`/api/v1/profile`)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/profile/me` | Any authenticated | Get own `profiles` row |
| `PATCH` | `/api/v1/profile/me` | Any authenticated | Update own profile fields (`targetCompanies`, `technicalSkills`, academics; `role` changes blocked) |
| `GET` | `/api/v1/profile/evidence-wallet` | Owner | Unified Evidence Wallet aggregating verified, imported, manually submitted, and unverified records |
| `GET` | `/api/v1/profile/students` | `placement_officer`, `admin` | Paginated student roster view |
| `GET` / `PUT` | `/api/v1/profile/platforms` | Owner | List or upsert platform connections (`platform_connections`) |
| `GET` / `POST` / `DELETE` | `/api/v1/profile/certificates` | Owner | Manage `certificates` |
| `POST` | `/api/v1/profile/certificates/upload` | Owner | Upload validated PDF/PNG/JPEG certificate (`<= 5 MB`) to private `certificates` Storage bucket |
| `GET` | `/api/v1/profile/certificates/:id/download-url` | Owner | Issue 120s signed Supabase Storage download URL for uploaded certificate |
| `GET` / `POST` / `DELETE` | `/api/v1/profile/projects` | Owner | Manage `projects` |
| `GET` / `POST` / `DELETE` | `/api/v1/profile/internships` | Owner | Manage `internships` |

---

## 4. Skills, Evidence & Skill Intelligence Engine (`/api/v1/skills`)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/skills/intelligence/methodology` | Public | Transparent scoring weights, confidence rules, and zero-weight study-hour policy |
| `GET` | `/api/v1/skills/intelligence` | Owner | Compute evidence-backed Skill Intelligence report (`?role=&referenceDate=`) from assessments, code submissions, projects, internships, certificates, platforms & activity |
| `GET` | `/api/v1/skills/catalog` | Any authenticated | List canonical `skills` catalog |
| `POST` | `/api/v1/skills/catalog` | `placement_officer`, `admin` | Add new skill definition |
| `GET` / `POST` | `/api/v1/skills/evidence` | Owner | List or add `skill_evidence` records |
| `PATCH` / `DELETE` | `/api/v1/skills/evidence/:id` | Owner | Update or delete own skill evidence |

---

## 5. Companies, Role Matching & Salary Intelligence (`/api/v1/companies`)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/companies/matches` | Owner | Compare student Skill Intelligence against all 6 company categories, matching/missing skills, skill gap %, OA readiness & CGPA criteria (`?category=&role=&city=`) |
| `GET` | `/api/v1/companies/salary-intelligence` | Owner | Return provenance-tagged salary benchmarks (`Source`, `Year`, `Role`, `Location`, `Compensation Type`, `Verification Status`) and 9-factor Salary Estimator (`?role=&city=&experienceBand=&company=`) |
| `POST` | `/api/v1/companies/salary-simulate` | Owner | Run what-if compensation scenario analysis over baseline evidence (non-guaranteed exploratory bands) |
| `GET` | `/api/v1/companies` | Any authenticated | List `companies` with nested `job_roles` (optional `?tier=`) |
| `POST` | `/api/v1/companies` | `placement_officer`, `admin` | Create company record |
| `GET` | `/api/v1/companies/roles` | Any authenticated | List `job_roles` (optional `?companyId=`) |
| `POST` | `/api/v1/companies/roles` | `placement_officer`, `admin` | Create job role |
| `GET` | `/api/v1/companies/salaries` | Any authenticated | Filter `salary_records` (`?role=&city=&experienceBand=`) |
| `POST` | `/api/v1/companies/salaries` | Any authenticated | Submit salary record (`verified` forced `false` / `unverified` for students) |

---

## 6. Assessments & Server Grading (`/api/v1/assessments`)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/assessments/question-bank` | Public | List original 12-category practice blueprints (omits hidden cases & answer keys) |
| `GET` | `/api/v1/assessments` | Any authenticated | List published `assessments` (`?category=&difficulty=`) |
| `POST` | `/api/v1/assessments` | `placement_officer`, `admin` | Create assessment |
| `GET` | `/api/v1/assessments/:id` | Any authenticated | Fetch assessment & `questions_public` (answer keys & hidden test cases omitted) |
| `POST` | `/api/v1/assessments/:id/questions` | `placement_officer`, `admin` | Add MCQ, coding, or debugging question |
| `POST` | `/api/v1/assessments/:id/questions/:questionId/run` | Owner | Execute sample test cases via isolated Judge0 sandbox (or Demo Mode fallback) |
| `POST` | `/api/v1/assessments/:id/questions/:questionId/submit-code` | Owner | Evaluate sample + hidden test cases via Judge0 (or Demo Mode) & persist submission/result |
| `POST` | `/api/v1/assessments/:id/submit` | Owner | Save `submissions` row & compute server-graded MCQ `assessment_results` |
| `GET` | `/api/v1/assessments/results/me` | Owner | Fetch own graded `assessment_results` |
| `GET` | `/api/v1/assessments/submissions/me` | Owner | Fetch submission history with execution mode, runtime, and memory metrics |
| `GET` | `/api/v1/assessments/analytics/me` | Owner | Topic-wise, difficulty-wise, improvement series & assessment recommendations |

---

## 7. Learning Logs, Resources & Plans (`/api/v1/learning`)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` / `POST` / `DELETE` | `/api/v1/learning/sessions` | Owner | Manage `activity_sessions` (`DELETE ?source=extension` clears tracked history) |
| `POST` | `/api/v1/learning/sessions/sync` | Owner | Batch idempotent sync from Chrome Extension (`clientSessionId`, `source='extension'`) |
| `GET` | `/api/v1/learning/analytics` | Owner | Daily/weekly/monthly totals, platform & subject breakdown, daily goal & streak |
| `GET` | `/api/v1/learning/resources` | Any authenticated | List `learning_resources` |
| `POST` | `/api/v1/learning/resources` | `placement_officer`, `admin` | Add curated learning resource |
| `GET` | `/api/v1/learning/courses` | Owner | Curated course recommendations (Striver A2Z, LeetCode, GfG, NPTEL, React, SQL, OS, Networks) personalized from weak skills |
| `POST` | `/api/v1/learning/plans/adaptive` | Owner | Build daily/weekly adaptive roadmap from target company, role, weak topics, study hours & deadline |
| `POST` | `/api/v1/learning/plans/rebalance` | Owner | Detect overdue missed tasks, allocate revision blocks & redistribute load within daily capacity |
| `POST` | `/api/v1/learning/assistant/chat` | Owner | Full-context AI Career Assistant (backend-only LLM keys, PII redaction, injection defense, Zod output validation & grounded mode) |
| `GET` / `POST` | `/api/v1/learning/plans` | Owner | List or create `learning_plans` |
| `POST` / `PATCH` | `/api/v1/learning/tasks` | Owner | Add or complete `learning_tasks` |

---

## 8. Resumes (Supabase Storage), Applications, Notifications & Admin

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/resumes` | Owner | List own `resumes` metadata |
| `POST` | `/api/v1/resumes/upload` | Owner | Upload validated PDF (`<= 5 MB`, `%PDF-` signature) to private `resumes` bucket |
| `POST` | `/api/v1/resumes/analyze-jd` | Owner | Compare sanitized resume against Job Description + real PlaceX projects & internships |
| `GET` | `/api/v1/resumes/:id/download-url` | Owner | Issue 120s signed Supabase Storage download URL |
| `DELETE` | `/api/v1/resumes/:id` | Owner | Delete resume metadata and storage object |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/v1/applications` | Owner | Manage `job_applications` |
| `GET` / `PATCH` | `/api/v1/notifications` | Owner | Read and mark `notifications` read |
| `PATCH` | `/api/v1/admin/users/:id/role` | `admin` | Update user role (`student` / `placement_officer` / `admin`) with audit log |
| `GET` | `/api/v1/admin/audit-logs` | `admin` | Paginated `audit_logs` query |

---

## 9. Platform Integrations & GitHub Project Analyzer (`/api/v1/integrations`)

See [INTEGRATIONS.md](INTEGRATIONS.md) for per-platform capability modes and technical limitations.

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/integrations/platforms` | Public | List all 11 supported platforms, API capabilities, and limitations |
| `POST` | `/api/v1/integrations/connect` | Owner | Validate host URL & link external platform account (`platform_connections`) |
| `POST` | `/api/v1/integrations/:platform/sync` | Owner | Live official API sync (`github`, `codeforces`, `gitlab`); rejects scraping-only platforms transparently |
| `POST` | `/api/v1/integrations/:platform/import` | Owner | Authorized JSON or CSV export import (classifies imported records as `imported`) |
| `GET` | `/api/v1/integrations/github/oauth-url` | Owner | Generate official GitHub OAuth authorize URL when `GITHUB_CLIENT_ID` is configured (`503` otherwise) |
| `POST` | `/api/v1/integrations/github/analyze` | Owner | Analyze GitHub repository (languages, structure, commits, README, complexity indicators + disclaimer) |
| `PATCH` | `/api/v1/integrations/evidence/:id/verify` | `placement_officer`, `admin` | Verify or unverify student evidence records with audit logging |
