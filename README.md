# CaseVerse — Detective Platform MVP1

A responsive, installable detective game platform built around data-driven cases and a content-agnostic rule engine.

## What is included

- Responsive Vietnamese investigation UI covering home, case list, case detail, scene search, evidence, characters, timeline, deduction, accusation and result.
- Six versioned case packages, including a new Easy/Medium/Hard set with 5 characters, 15 evidence items, timelines, murderer and 2–3 endings each.
- Generic typed rule engine in `packages/engine`.
- NestJS Clean Architecture API scaffold, Prisma AI-first schema and database seed.
- PostgreSQL, Redis, MinIO, web and API orchestration through Docker Compose.
- PWA manifest and offline shell service worker.

## Run the web experience

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Run the full local stack

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1
- Swagger: http://localhost:4000/docs
- MinIO Console: http://localhost:9001

Local credentials are intentionally development-only and should be replaced outside local use.

## Repository map

```text
apps/web          Web workspace marker (runnable surface is at root)
apps/api          NestJS API with domain/application/infrastructure/presentation
packages/ui       Shared design tokens
packages/engine   Content-agnostic game engine
packages/shared   Shared contracts
packages/rules    Rule vocabulary
cases             Versioned authored case packages
docker            Container definitions
docs              Architecture decisions
```

The next release plan is documented in
[`docs/mvp2-ai-case-generation.md`](docs/mvp2-ai-case-generation.md).
