# PlacementIQ Frontend

React + TypeScript + Vite + Tailwind CSS web client for PlacementIQ (*From Learning to Earning*).

> **Current Status:** Complete interactive frontend foundation running on local demo/mock state (`localStorage`). No backend or Supabase endpoints are connected yet.

## Directory Structure

- `src/components/layout/` — AppShell (responsive sidebar + topbar + quick-search), AuthLayout, BrandMark
- `src/components/ui/` — Reusable design system primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `Modal`, `Tabs`, `ProgressBar`, `StatCard`, `PageHeader`, `EmptyState`, `ToastContainer`)
- `src/context/` — `AppProvider` and `useApp` stateful demo store with light/dark theme persistence
- `src/data/` — Realistic sample datasets (`mockData.ts`)
- `src/hooks/` — Chart theme synchronization (`useChartTheme`)
- `src/pages/` — All 15 routed pages (Landing, Auth, Dashboard, Profile, Skill Analysis, Learning Tracker, Assessments, Company Explorer, Salary Intelligence, Learning Roadmap, Resume Analyzer, Job Application Tracker, Settings)
- `src/types/` — Shared TypeScript domain interfaces
- `src/utils/` — Readiness scoring, company fit, and local ATS resume diagnostics

## Scripts

```bash
npm run dev      # Start Vite development server
npm run build    # Typecheck (tsc -b) + production bundle (vite build)
npm run lint     # ESLint checks
npm run preview  # Preview production build
```
