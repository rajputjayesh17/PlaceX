# PlacementIQ

> **From Learning to Earning.**

PlacementIQ is a student placement intelligence platform that helps students track placement readiness, manage resumes and applications, and capture live opportunities directly from job portals via a companion browser extension.

## Repository Structure

```text
PlaceX/
├── frontend/            # React + TypeScript + Vite web application
├── backend/             # Node.js + Express + TypeScript REST API & Supabase integration
├── extension/           # Chrome Extension (Manifest V3) companion architecture
├── docs/                # Architecture and development roadmap documentation
│   ├── ARCHITECTURE.md
│   └── ROADMAP.md
├── PROJECT_STATUS.md    # Current phase, completed milestones, and next actions
├── README.md
└── .gitignore
```

## Technology Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express, TypeScript
- **Database, Auth & Storage:** Supabase (PostgreSQL with Row-Level Security, Supabase Auth, Supabase Storage)
- **Browser Extension:** Chrome Extension (Manifest V3)

## Documentation

- [Project Architecture](docs/ARCHITECTURE.md)
- [Development Roadmap](docs/ROADMAP.md)
- [Project Status](PROJECT_STATUS.md)

## Environment Setup

Environment variable templates are provided per package:

- `frontend/.env.example`
- `backend/.env.example`
- `extension/.env.example`

Copy each `.env.example` to `.env` locally when starting implementation. Never commit `.env` files or API keys to Git.

## Current Phase

This repository is currently in **Phase 0 (Foundation & Architecture)**. No application features have been implemented yet. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for details.
