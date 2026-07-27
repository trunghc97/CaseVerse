# CaseVerse — Detective Platform MVP1 + MVP2 vertical slice

A responsive, installable detective game platform built around data-driven cases and a content-agnostic rule engine.

## What is included

- Responsive Vietnamese investigation UI covering home, case list, case detail, scene search, evidence, characters, timeline, deduction, accusation and result.
- Six versioned case packages, including a new Easy/Medium/Hard set with 5 characters, 15 evidence items, timelines, murderer and 2–3 endings each.
- Generic typed rule engine in `packages/engine`.
- NestJS Clean Architecture API scaffold, Prisma AI-first schema and database seed.
- PostgreSQL, Redis, MinIO, web and API orchestration through Docker Compose.
- PWA manifest and offline shell service worker.
- AI Case Studio brief wizard, staged generation jobs, revision editing, playtest,
  deterministic validation/repair and immutable publishing.
- Configurable structured LLM HTTP adapter with a deterministic zero-cost fallback
  for local development and acceptance tests.
- Case Package v2 JSON Schema, migration/validation CLI and 20 benchmark briefs.

## Run the web experience

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Run the API separately for Case Studio:

```bash
cd apps/api
npm install
npm run build
npm run start
```

## Run the full local stack

```bash
docker compose up --build --wait
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1
- Swagger: http://localhost:4000/docs
- MinIO Console: http://localhost:9001

Local credentials are intentionally development-only and should be replaced outside local use.

The Compose stack includes health checks for web, API, PostgreSQL, Redis and MinIO. API
startup applies Prisma migrations and runs the idempotent case seed before NestJS
starts; web waits until the API is healthy.

## Configure an AI provider

Case Studio runs without a key by cloning a difficulty-matched authored template.
To use a structured-output LLM, configure the generic HTTP adapter:

```bash
LLM_PROVIDER=my-provider
LLM_BASE_URL=https://provider.example/v1/chat/completions
LLM_API_KEY=...
LLM_MODEL=...
```

The endpoint must accept a chat-completions style JSON request and return either a
JSON object in `casePackage` or JSON text in `choices[0].message.content`. Every
response still passes the deterministic validator before publishing.

## Quality gates

```bash
npm test
npm run cases:validate

cd apps/api
npm test
npm run build
DATABASE_URL=postgresql://caseverse:caseverse@localhost:5432/caseverse npm run prisma:validate
```

The root test covers ESLint, the rule engine, all six authored packages and the
production web build. API acceptance covers all 20 benchmark briefs, reference
integrity, blocking invalid publishes and published-version immutability.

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

The MVP2 roadmap and the implemented vertical slice are documented in
[`docs/mvp2-ai-case-generation.md`](docs/mvp2-ai-case-generation.md).
