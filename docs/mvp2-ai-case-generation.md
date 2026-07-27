# MVP2 — AI Case Generation

## Implementation status

The first runnable vertical slice is implemented:

- Case Package v2 schema, six migrated authored cases and deterministic validators.
- 20 benchmark briefs with automated generation acceptance.
- Provider-neutral interface, configurable structured HTTP LLM adapter and offline
  deterministic fallback.
- Staged jobs, retry metadata, draft revisions, validation, repair, preview and
  immutable runtime publish APIs.
- Case Studio brief form, progress, validation panel, revision editing, engine
  playtest and publish flow.
- Prisma models and initial PostgreSQL migration for the production persistence
  layer.

Remaining production work is Redis/BullMQ execution, Prisma-backed repositories,
author/publisher RBAC, artifact checksum caching, moderation and model-specific
quality tuning. See `mvp2-acceptance-report.md` for tested scope and evidence.

## Outcome

MVP2 adds a Case Studio where an author describes a case and receives a playable,
versioned draft. AI generates content only. It never executes rules, mutates a live
game session, or publishes directly.

The release is successful when an editor can:

1. Choose theme, tone, difficulty, play time, setting and constraints.
2. Generate a complete case draft with story, 4–6 characters, 15–20 evidence
   items, locations, timeline, dialogues, objectives, rules and 2–3 endings.
3. See deterministic validation errors and request a targeted rewrite.
4. Preview the draft with the existing data-driven engine.
5. Approve and publish an immutable case version.

## Product scope

### Included

- Case Studio generation wizard.
- Asynchronous generation jobs with progress and retry.
- Provider-neutral LLM adapter and versioned prompts.
- Structured output into the Case Package schema.
- Automated critique and targeted repair passes.
- Deterministic structural, logical and solvability validation.
- Human preview, editing, approval and publishing.
- Token, latency, cost and prompt-version audit trail.
- Optional portrait/evidence image generation stored in MinIO.

### Excluded

- AI NPC chat during gameplay.
- AI hints during a live session.
- Multiplayer generation sessions.
- Community publishing and marketplace moderation.
- Voice generation.
- Fully autonomous publishing.

## Generation pipeline

```text
Author brief
  → Brief normalization
  → Mystery outline
  → Cast + motive graph
  → Canonical timeline
  → Evidence graph
  → Dialogue + objectives
  → Rules + endings
  → AI critique
  → Targeted repair
  → Schema validation
  → Logic/reachability validation
  → Human preview
  → Publish immutable version
```

Each stage writes a JSON artifact. A failed stage can be retried without paying to
regenerate the whole case.

## Safety and quality gates

A generated draft cannot enter `PUBLISHED` until every blocking check passes:

- Exactly one canonical murderer for MVP2.
- Every referenced character, location, evidence, event and dialogue ID exists.
- No evidence is unlocked by itself.
- No rule cycle can create an infinite trigger loop.
- Every required location and final accusation is reachable.
- At least one valid evidence path reaches each non-bad ending.
- The good ending requires the murderer plus a minimum evidence threshold.
- Timeline actors cannot be in incompatible locations at the same time.
- Fake evidence is disprovable by another reachable clue.
- Hidden facts used in the solution are surfaced through evidence or dialogue.
- Difficulty metrics stay inside the requested band.
- Content moderation and author review pass.

The engine remains deterministic. Generated prose can change, but rule operators
remain restricted to `packages/rules`.

## Difficulty contract

| Metric | Easy | Medium | Hard |
|---|---:|---:|---:|
| Required evidence for good ending | 3–4 | 5–7 | 8–10 |
| Red herrings | 0–1 | 2–3 | 3–5 |
| Rule-chain depth | 1–2 | 2–3 | 3–5 |
| Timeline conflicts | 1 | 2–3 | 4–6 |
| Optional/secret branches | 0 | 0–1 | 1–2 |
| Target play time | 35–50 min | 60–80 min | 90–120 min |

These are validator inputs, not prompt-only suggestions.

## Backend additions

### New application modules

- `CaseGenerationService`: orchestrates stages and idempotency.
- `GenerationQueue`: Redis/BullMQ jobs, retries and cancellation.
- `LlmProvider`: provider-neutral structured generation interface.
- `CasePackageValidator`: JSON Schema and reference integrity.
- `CaseLogicValidator`: reachability, cycles, endings and timeline checks.
- `CasePublishingService`: approval and immutable version creation.
- `GenerationTelemetry`: tokens, cost, latency and failure reason.

### New persistence models

- `GenerationJob`: status, stage, progress, requested constraints and owner.
- `CaseDraft`: editable working copy and schema version.
- `GenerationArtifact`: prompt version, model, stage input/output and checksum.
- `ValidationReport`: blocking errors, warnings and quality metrics.
- `CaseRevision`: human or AI edits with provenance.
- `PromptTemplate`: versioned system/developer templates.

### Proposed REST API

```text
POST   /api/v1/case-generations
GET    /api/v1/case-generations/:jobId
POST   /api/v1/case-generations/:jobId/retry
POST   /api/v1/case-drafts/:draftId/validate
POST   /api/v1/case-drafts/:draftId/repair
GET    /api/v1/case-drafts/:draftId/preview
PATCH  /api/v1/case-drafts/:draftId
POST   /api/v1/case-drafts/:draftId/publish
```

Generation endpoints require an authenticated author role. Publishing requires a
separate approval permission.

## Frontend additions

- Case Studio dashboard.
- Six-step brief wizard.
- Live generation progress with stage-level retry.
- Structured editor for story, cast, timeline, evidence, rules and endings.
- Validation panel with direct links to invalid entities.
- Graph preview for evidence → rule → ending reachability.
- Playtest mode using an isolated draft session.
- Publish review showing prompt/model provenance and unresolved warnings.

## Delivery estimate

Assumption: one technical lead/backend engineer, one full-stack engineer, one
AI/prompt engineer shared for most of the project, plus part-time product design
and QA/content review.

| Workstream | Effort |
|---|---:|
| Case schema v2 + validators | 4 person-weeks |
| Generation orchestration + LLM adapter | 5 person-weeks |
| Queue, persistence, retry and telemetry | 3 person-weeks |
| Case Studio wizard + progress UI | 4 person-weeks |
| Structured editor + validation panel | 5 person-weeks |
| Preview, playtest and publishing workflow | 3 person-weeks |
| Prompt evaluation set + quality tuning | 4 person-weeks |
| QA, security, documentation and rollout | 3 person-weeks |
| **Total** | **31 person-weeks** |

Expected calendar time is **8 weeks** for the team above:

1. Weeks 1–2: schema v2, author brief and validator foundations.
2. Weeks 3–4: staged generation, queue, artifacts and initial prompts.
3. Weeks 5–6: editor, repair loop, preview and playtest.
4. Week 7: evaluation set, quality tuning, permissions and telemetry.
5. Week 8: regression, security review, pilot authoring and release.

## Runtime cost model

Do not hard-code vendor prices. Store provider/model pricing in configuration and
calculate per job:

```text
generation_cost =
  Σ(input_tokens × input_price_per_token)
  + Σ(output_tokens × output_price_per_token)
  + image_generation_cost
  + storage_cost
```

Set product guardrails per job:

- Maximum generation stages and repair passes.
- Maximum token budget.
- Maximum image count.
- Warning at 70% budget and hard stop at 100%.
- Cache unchanged stage outputs by input checksum.

The dashboard should report cost per successful published case, not only cost per
generation attempt.

## Acceptance criteria

- At least 20 benchmark briefs across all difficulty levels.
- At least 90% of jobs produce schema-valid drafts without manual JSON repair.
- At least 80% pass logic validation after no more than one targeted repair.
- No generated case can publish with a blocking validator error.
- A failed stage can resume without regenerating completed stages.
- Every published case records prompt version, model, validation report and human
  approver.
- Existing six authored cases play unchanged when AI services are unavailable.
