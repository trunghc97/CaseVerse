# MVP2 Vertical Slice — Acceptance Report

Date: 2026-07-27

## Accepted scope

- Six authored Case Package v2 files remain playable without an AI service.
- Case Studio creates asynchronous staged jobs from an author brief.
- Provider selection is configuration-driven; local/test uses a deterministic
  fallback and production can call a structured-output HTTP LLM.
- Generated drafts record provider, model, prompt version and generation job.
- Authors can edit title/description, save a revision, validate, repair, playtest
  with the existing engine and publish.
- Publishing rejects blocking errors and published draft versions are immutable.
- Initial PostgreSQL migration includes generation jobs, artifacts, drafts,
  validation reports, revisions and prompt templates.

## Automated evidence

| Gate | Result |
|---|---|
| ESLint | Pass |
| Web production build | Pass |
| Rule engine tests | 2/2 pass |
| Case package tests | 3/3 pass |
| Authored package validator | 6/6 pass |
| API integration tests | 3/3 pass |
| Benchmark generation | 20/20 schema + logic valid |
| Invalid publish protection | Pass |
| Immutable published revision | Pass |
| Prisma format + validate | Pass |
| Live API health/catalog/generate/validate/publish | Pass |
| Desktop browser flow | Pass |
| Mobile 390 × 844, horizontal overflow | Pass, 0 px |
| Browser console errors | Pass, none |
| Docker Compose build | Pass |
| PostgreSQL migration + seed | Pass, 1 migration and 6 cases |
| Container dependency checks | Pass: Redis PONG, MinIO HTTP 200 |
| Containerized generation/validate/publish | Pass |
| Production runtime dependency audit | Pass: API 0 vulnerabilities; web excludes vulnerable optional Next peer |

The browser run also verified revision 1 → 2, isolated engine playtest, the evidence
collection notification and the classified evidence-file modal.

## Docker acceptance

The complete five-service stack was built and started with Docker Compose. The
first build exposed a missing `.dockerignore`, which sent more than 1.2 GB of local
dependencies and Git data to BuildKit. The ignore file is now included; the build
context is below 1 MB for the web source and subsequent builds use cached dependency
layers. All five services have health checks, API waits for its infrastructure, and
web waits for a healthy API.
Multi-stage runtime images exclude build dependencies and npm caches. The web image
was reduced from 1.57 GB to 544 MB and the API image from 1.06 GB to 791 MB. Web
runtime also omits the unused optional Next.js peer while retaining the
platform-specific Rolldown native binding required by Vinext.

## Production follow-ups

This is a vertical slice, not the full eight-week production release. Before public
authoring, replace in-memory generation storage with the Prisma repository, move job
execution to Redis/BullMQ, add author/publisher RBAC and approval identity, persist
stage artifacts for true cross-process resume, add moderation, and run the benchmark
suite against the selected paid model.
