# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev` — start dev server (Next.js 16, http://localhost:3000)
- `npm run build` — production build
- `npm run lint` — ESLint (flat config, ESLint 9)
- `npx prisma generate` — generate Prisma client
- `npx prisma db push` — push schema to database
- `npx prisma studio` — open Prisma Studio (database GUI)
- No test framework is configured

## Architecture

**Unexia Impact Calculator** — a Next.js 16 app for creating health-impact projection projects. Uses React 19, Tailwind CSS v4, shadcn/ui v4, Prisma ORM, and OpenAI for AI-powered estimations.

### Data flow

```
Server Component (page.tsx)
  → fetches data via api-client.ts → Next.js API routes
  → passes to ProjectProvider (Zustand store)
    → ProjectForm (shell) / ReportView
      → Section components read/write via useProjectStore selectors
        → Server Actions for CRUD mutations
```

### Key flows

1. **Project list** (`src/app/page.tsx`) — Server Component, fetches projects server-side, delegates interactivity to `ProjectList` client component
2. **New project** (`src/app/projects/new/page.tsx`) — client component, wraps `ProjectForm` in `ProjectProvider` with empty project
3. **Edit/view project** (`src/app/projects/[id]/page.tsx`) — Server Component fetching project, delegates to `client.tsx` which wraps in `ProjectProvider`; shows `ProjectForm` for drafts, `ReportView` for submitted
4. **Run simulation** — calls `/api/simulation/[projectId]/simulate` which uses AI services to estimate parameters and calculate HLY impact

### Database (Prisma)

- `prisma/schema.prisma` — defines `Project` and `SimulationResult` models
- `src/lib/prisma.ts` — Prisma client singleton
- **Local development:** SQLite (`file:./dev.db`)
- **Production (Vercel):** PostgreSQL via `DATABASE_URL`
- Models:
  - `Project` — 50+ fields across 9 form sections (identity, population, intervention, evidence, timeline, budget, milestones, model params, indicators)
  - `SimulationResult` — stores calculated HLY, dollar value, cost-effectiveness, AI estimation metadata, and provenance tracking

### API Routes (Next.js App Router)

All API routes are in `src/app/api/`:

- `GET/POST /api/projects` — list all projects / create new project
- `GET/PUT/DELETE /api/projects/[id]` — get, update, or delete a project
- `POST /api/simulation/[projectId]/simulate` — run impact simulation with AI estimation
- `GET /api/simulation/[projectId]/latest` — get latest simulation result
- `GET /api/simulation/reference` — get reference data (countries, diseases, etc.)
- `GET /api/health` — health check endpoint

### Services Layer

Located in `src/lib/services/`:

- `impact-calculator.ts` — calculates HLY (Healthy Life Years) gained, dollar value, cost-per-HLY using simplified formula (to be upgraded to full life table engine)
- `ai-baseline.ts` — AI-powered estimation of epidemiological parameters (prevalence, incidence, disability weight, VSLY, etc.) using OpenAI GPT-4o
- `ai-evidence.ts` — AI-powered evidence search for intervention effectiveness using OpenAI GPT-4o-mini
- `data-service.ts` — orchestrates data fetching from multiple sources
- `provenance.ts` — data provenance tracking types and constants (tracks source of each parameter: GBD, WHO, AI, user override)

### API Client (server-only)

- `src/lib/api-client.ts` — server-only fetch wrapper; auto-detects base URL (localhost, Vercel); exports `apiFetch<T>(path, options)` with `next: { tags }` for cache tagging
- `src/lib/projects.ts` — async `getAllProjects()` and `getProject(id)` backed by `apiFetch`
- `src/lib/errors.ts` — `ApiError` class (status, code, message)
- `src/app/actions/projects.ts` — Server Actions (`createProject`, `updateProject`, `deleteProject`) with `updateTag()` for cache invalidation; return `ActionResult<T>` (success/error objects, no throws)

### Environment Variables

- `DATABASE_URL` — Prisma database connection string (SQLite locally, PostgreSQL on Vercel)
- `OPENAI_API_KEY` — OpenAI API key for AI estimation services
- `NEXT_PUBLIC_API_URL` — (optional) override API base URL

### State management (Zustand)

- `src/stores/project-store.ts` — factory `createProjectStore(initialData)` (not a singleton); holds `data: ProjectData`, `errors`, `activeSection`; exposes `update`, `updateRow`, `addRow`, `removeRow`, `validateField`, `validateAll`, `getData`
- `src/stores/use-project-field.ts` — convenience hook returning `{ value, error, onChange, onBlur }` for any field key
- `src/components/project-form/project-provider.tsx` — React context wrapping a Zustand store instance; exports `useProjectStore(selector)`

### Validation (Zod)

- `src/lib/validation/project-schema.ts` — full Zod schema for `ProjectData` (~50 fields + array rows)
- `src/lib/validation/section-schemas.ts` — per-section `.pick()` subsets (s1–s9)
- Validation triggers: on blur (`validateField`), on submit (`validateAll`); errors stored in Zustand and displayed via `Field` component's `error` prop

### Types & constants

- `src/lib/types.ts` — `ProjectData` interface (9 form sections), `createEmptyProject()` factory
- `src/lib/constants.ts` — all dropdown/select option arrays, nav section definitions, `getLabel()`/`getGroupedLabel()` helpers

### Form components

- `src/components/project-form/project-form.tsx` — layout shell (~95 lines): sidebar nav, scroll spy, renders 9 section components
- `src/components/project-form/sections/` — one file per section (`section-identity.tsx` through `section-indicators.tsx` + `submit-card.tsx`); each reads/writes via `useProjectStore` selectors
- `src/components/project-form/` — shared primitives: `Field` (with `error` prop), `SectionCard`, `InfoBox`, `AddBtn`, `RemoveBtn`, `ModelRow`

### Report components

- `src/components/report/report-view.tsx` — composes 8 section components (cover, context, impact-results, evidence, parameters, milestones, oracle-feed, economic)
- Each report section receives `project: ProjectData` as prop

### UI primitives

- `src/components/ui/` — shadcn/ui v4 components (button, card, select, input, etc.)
- `src/components/shared/top-bar.tsx` — shared header bar

### Styling

- Tailwind CSS v4 with custom Unexia design tokens in `src/app/globals.css` (e.g., `--color-accent-blue`, `--color-ink`, `--color-faint`)
- shadcn semantic tokens mapped to the Unexia palette in the same file
- Fonts: Sora (sans) and JetBrains Mono (mono) via `next/font/google`

### Conventions

- Pages that fetch data are Server Components (`page.tsx`); interactive components are `"use client"`
- Path alias: `@/*` maps to `./src/*`
- Dynamic route params are `Promise`-based (Next.js 16) — use `await params` in Server Components
- `export const dynamic = "force-dynamic"` on pages that fetch from the backend (prevents static generation failures when no backend is running)
- Form sections are self-contained — add new sections by creating a file in `sections/`, adding the fields to `ProjectData`, the Zod schema, and the section schema pick
- Server Actions return `ActionResult<T>` objects (`{ success, data?, error? }`) — never throw
- Zustand store is a factory (not singleton) — each project gets its own store instance via `ProjectProvider`
- API routes use Prisma directly for database operations
- AI services use OpenAI SDK with structured JSON output