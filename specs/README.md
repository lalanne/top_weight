# Specs — Spec-Driven Development

Top Weight is being rewritten from native Swift to Expo + Firebase, the same
stack and process as the sibling projects `da2` and `cheap`. Start with
[000](000-overview.md).

Rules:

1. **No code without an approved spec.** Every feature has a spec file here,
   numbered in build order.
2. **Specs are the source of truth.** If requirements change, the spec is
   edited first, then the code.
3. **Acceptance criteria are the definition of done.** A feature ships only
   when every criterion in its spec passes.
4. **One spec at a time.** Implement, verify against criteria, then move to
   the next.
5. **Discussion happens on the spec, not the code.** Open questions are
   listed at the end of each spec and resolved there before approval.

## Spec index

| # | Spec | Status |
|---|------|--------|
| 000 | [Product overview & stack (Swift → Expo + Firebase)](000-overview.md) | draft |
| 001 | [Authentication (Google + email/password, account deletion)](001-auth.md) | draft |
| 002 | [Design system & visual language](002-design-system.md) | draft |
| 003 | [Profiles & exercises](003-profiles-and-exercises.md) | draft |
| 004 | [Record a workout](004-record-workout.md) | draft |
| 005 | [History](005-history.md) | draft |
| 006 | [Personal bests (Tops)](006-personal-bests.md) | draft |
| 007 | [Evolution & Compare charts](007-evolution-and-compare.md) | draft |
| 008 | [One-time data migration (Supabase → Firebase)](008-data-migration.md) | draft |
| 009 | [iOS deployment (TestFlight → App Store)](009-ios-deployment.md) | draft |
| 010 | [Web deployment (Firebase Hosting)](010-web-deployment.md) | draft |
| 011 | [CI, lint & format](011-ci-and-tooling.md) | draft |

Status values: `draft` → `approved` → `implemented` → `verified`.

## Build order

1. **Scaffold** (not a spec): Expo app, Firebase wiring, Jest + emulator
   config copied from `cheap`. Deletes the Swift project. **011** lands in
   the same PR so CI covers everything after it.
2. **002** design system, then **001** auth (its data and rules layers
   can be built in parallel with 002; its screen waits for 002).
3. **003 → 004 → 005 → 006 → 007**: feature parity with the Swift app.
4. **008** migration, run against production only after 003–007 are
   `implemented`.
5. **009** iOS, then **010** web.

## Open questions that block approval

Collected from the specs:

| Spec | Question | Recommendation |
|---|---|---|
| 000 | Keep bundle id `com.topweight.app` or move to `com.lalanne.topweight`? | Keep (same App Store record) |
| 000 | Android without a v1 launch slot? | Yes |
| 001 | Require email verification? | No (today's decision) |
| 001 | Sign in with Apple now or before External testing? | Now (App Store is the target) |
| 008 | Who has data in Supabase today? | — |

## Workflow

1. Draft a spec: requirements, data model, Given/When/Then acceptance
   criteria, and a Verification plan mapping each criterion to a test layer.
2. Discuss and revise it in place until it's `approved`.
3. Write the tests the Verification plan calls for and confirm they fail.
   Only then implement, moving the spec to `implemented` once every
   criterion's test passes.
4. Mark `verified` once it's been checked on the running app.
