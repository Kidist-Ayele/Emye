# Mela Web (Next.js App Router PWA)

Offline-first, PIN-encrypted survivor healing companion built with Next.js (App Router, TypeScript, static export).

## Run in development

```bash
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api/*` to the Go backend on `http://localhost:8080`.

## Build static PWA (served by Go backend)

```bash
npm run typecheck
npm run build
```

Static output is generated in `out/` and copied to `dist/` for `../backend` (`./mela -web ../web/dist`).

## Structure

- `src/app/(marketing)` — disguised `"Notes"` decoy entry & PIN lock
- `src/app/(onboarding)` — language, role selection, healing path, and urgent first-step check
- `src/app/(platform)` — authenticated platform routes (dashboard, healing, journal, support, safety, urgent-care, reporting, courses, supporter, settings)
- `src/components/{ui,layout,shared}` — shared UI primitives, Navbar, Footer, Logo, QuickExit, AudioPlayer
- `src/components/<domain>` — feature views per task area
- `src/services/`, `src/hooks/`, `src/lib/`, `src/types/`, `src/constants/`, `src/contexts/`, `src/providers/`, `src/data/`
