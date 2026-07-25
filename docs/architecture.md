# CaseVerse architecture

CaseVerse separates the generic game engine from authored case content. The web client renders state, the NestJS API orchestrates use cases, PostgreSQL stores versioned content and saves, Redis caches published definitions/session snapshots, and MinIO stores portraits, audio, and evidence media.

## Clean Architecture

- **Domain:** case definitions, game sessions, rules, endings; no framework imports.
- **Application:** list/load case, start/save session, apply action, submit accusation.
- **Infrastructure:** Prisma repositories, Redis cache, MinIO adapter, JWT adapter.
- **Presentation:** REST controllers and Swagger DTOs.

## Rule execution

Player action → immutable state update → evaluate matching conditions → execute typed actions → persist snapshot → return unlocked content. Case JSON owns all conditions and actions; the engine only recognizes operators.

## AI-first contract

Future generators must output a versioned case package validated by JSON Schema. Generation never executes game logic. Publishing runs structural validation, reachability checks, murderer uniqueness, ending reachability, timeline consistency, and rule-cycle detection before content is accepted.

## Expansion seams

Game sessions already isolate player state from case content. Multiplayer adds a party/session event stream; AI NPC adds an application adapter; marketplace adds ownership and moderation around the same versioned package; a graph projection can consume characters, evidence, events and relationships without replacing PostgreSQL.

The scoped AI authoring plan, validation gates and delivery estimate are documented in [MVP2 — AI Case Generation](./mvp2-ai-case-generation.md).
