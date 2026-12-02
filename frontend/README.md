# MyBookshelf Frontend

React 19 + TypeScript + Vite 8 Single Page Application for **MyBookshelf**.

## Architecture

The codebase follows a unidirectional **App → Features → Shared** dependency layout:

```text
frontend/src/
├── app/        # Bootstrapping, Router, React Query config, AppLayout shell
├── features/   # Domain slices: accounting, analytics, auth, landing, library, reading, settings
└── shared/     # Reusable UI primitives, API client, OpenAPI schema types, shared hooks/utilities
```

- Cross-feature imports (`@features/A` importing from `@features/B`) are prohibited.
- Upward imports from `shared/` into `features/` or `app/` are prohibited.
- TypeScript path aliases (`@app/*`, `@features/*`, `@shared/*`) are configured in [tsconfig.app.json](./tsconfig.app.json) and [vite.config.ts](./vite.config.ts), with `"noUnusedLocals": true` and `"noUnusedParameters": true`.

## Prerequisites

- Node.js 20+ and npm
- Running Laravel API backend (defaults to `http://localhost:8000/api`; override via `VITE_API_URL`)

## Development Commands

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Typecheck (strict unused checks enabled)
npm run typecheck

# Lint with Oxlint (0 warnings enforced)
npm run lint

# Run Vitest + MSW unit/component tests
npm run test:unit

# Run production build & bundle size budget check
npm run build
npm run check:budget

# Regenerate OpenAPI types from ../openapi.json
npm run generate:api
```
