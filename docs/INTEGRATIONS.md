# PlaceX — Platform Integrations, GitHub Analyzer & Evidence Wallet

This document defines the honest integration boundary, official API usage, evidence classifications, and technical limitations for all 11 supported student platforms.

## 1. Platform Support Matrix

| # | Platform | Integration Mode | Live Sync? | Evidence Classification | Technical Limitations & Authorized Alternatives |
| --- | --- | --- | --- | --- | --- |
| 1 | **GitHub** | Official REST v3 API (`api.github.com`) | Yes | `verified` | Unauthenticated calls are capped at 60 req/hr per IP and public repos only. Set `GITHUB_TOKEN` or user OAuth token for 5,000 req/hr. |
| 2 | **Codeforces** | Official Public API (`codeforces.com/api`) | Yes | `verified` | Exposes public handle info and submissions only (recent 200 submissions sampled per sync to stay rate-limit friendly). |
| 3 | **GitLab** | Official REST v4 API (`gitlab.com/api/v4`) | Yes | `verified` | Reads public `gitlab.com` profiles and public projects only; private or self-hosted instances require OAuth setup. |
| 4 | **LeetCode** | Profile URL + Authorized JSON Import | No | `imported` / `unverified` | No official public third-party REST/OAuth student API (internal GraphQL is anti-bot gated). PlaceX never scrapes or bypasses protections; users link profile URLs or import exported stats JSON. |
| 5 | **GeeksforGeeks** | Profile URL + Authorized Import / Manual | No | `imported` / `manually_submitted` | No official public REST or OAuth API for student scores. Profile URL linking and manual/JSON submission supported. |
| 6 | **Coursera** | Profile URL + Certificate Upload + Import | No | `manually_submitted` / `imported` | Official APIs require partner/enterprise OAuth agreements. Users attach `coursera.org/verify/...` URLs, upload PDF/image certificates, or import exports. |
| 7 | **Udemy** | Profile URL + Certificate Upload + Import | No | `manually_submitted` / `imported` | No open student API for personal course completions. Supports certificate URLs (`ude.my/UC-...`), PDF/image uploads, and authorized JSON imports. |
| 8 | **NPTEL** | Profile URL + Certificate Upload + Import | No | `manually_submitted` / `imported` | No public external student API. Supports e-certificate PDF/image upload and credential links; Placement Officers can mark verified after audit. |
| 9 | **ExusSkills** | Profile URL + Certificate Upload + Import | No | `manually_submitted` / `imported` | No official public OAuth/REST API. Supports profile URL, file upload, and JSON completion import. |
| 10 | **LinkedIn** | Profile URL + LinkedIn Data Archive Import | No | `imported` / `unverified` | LinkedIn restricts API profile scopes to approved Partner apps and prohibits scraping. Supports profile URL linking and official LinkedIn Data Export JSON/CSV import. |
| 11 | **Internshala** | Profile URL + Certificate Upload + Import | No | `manually_submitted` / `imported` | No official public student API. Supports profile URL, training/internship certificate upload, and authorized import. |

## 2. GitHub Project Analyzer Methodology & Disclaimer

`POST /api/v1/integrations/github/analyze` queries official GitHub REST endpoints (`/repos/{owner}/{repo}`, `/languages`, `/git/trees/{branch}?recursive=1`, `/commits?per_page=30`, `/readme`) and derives:
- Repository description, topics, license, stars, forks, open issues, and latest push timestamp
- Language byte distribution percentages
- Repository structure signals (`src/`, `tests/`, `docs/`, `.github/workflows/`, `Dockerfile`, dependency manifests)
- Commit history sample (distinct authors, activity window, descriptive commit-message ratio)
- README documentation metrics (length, headings, setup & architecture sections)
- Transparent complexity indicators (`Introductory` / `Moderate` / `Substantial`)

> **Important Disclaimer:** Commit count and repository metadata alone do **not** prove coding ability or software engineering depth. Complexity indicators summarize observable structural, documentation, and testing signals only.

## 3. Evidence Wallet Classifications

Every item in `/api/v1/profile/evidence-wallet` carries explicit provenance:
- **Verified (`verified`)**: Retrieved directly from an official API (`GitHub`, `Codeforces`, `GitLab`) or verified by an authorized `placement_officer` / `admin`.
- **Imported (`imported`)**: Parsed from a student's authorized platform export JSON/CSV.
- **Manually Submitted (`manually_submitted`)**: Entered manually or uploaded directly as a validated PDF/PNG/JPEG certificate into private Supabase Storage (`certificates` bucket).
- **Unverified (`unverified`)**: Linked profile URL or external credential link pending verification.
