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
| 000 | [Product overview & stack (Swift → Expo + Firebase)](000-overview.md) | approved |
| 001 | [Authentication (Google, Apple, email/password; account deletion)](001-auth.md) | implemented |
| 002 | [Design system & visual language](002-design-system.md) | implemented |
| 003 | [Profiles & exercises](003-profiles-and-exercises.md) | implemented |
| 004 | [Record a workout](004-record-workout.md) | implemented |
| 005 | [History](005-history.md) | implemented |
| 006 | [Personal bests (Tops)](006-personal-bests.md) | implemented |
| 007 | [Evolution & Compare charts](007-evolution-and-compare.md) | implemented |
| 008 | [One-time data migration (Supabase → Firebase)](008-data-migration.md) | implemented (criterion 8 manual at cut-over) |
| 009 | [iOS deployment (TestFlight → App Store)](009-ios-deployment.md) | implemented (build + TestFlight upload verified; device checks pending) |
| 010 | [Web deployment (Firebase Hosting)](010-web-deployment.md) | implemented in repo (manual criteria pending Firebase project) |
| 011 | [CI, lint & format](011-ci-and-tooling.md) | implemented (5–6 verified; 1–4 green on GitHub, red path not yet observed) |
| 012 | [Import from the previous version (on-device data)](012-import-from-previous-version.md) | implemented (criterion 8 manual on TestFlight build 7) |

Status values: `draft` → `approved` → `implemented` → `verified`.

## Build order

1. ✅ **Scaffold** (not a spec, done 2026-12-26): Expo app, Firebase
   wiring, Jest + emulator config copied from `cheap`. Deleted the Swift
   project. **011** landed in the same commit so CI covers everything
   after it.
2. **002** design system, then **001** auth (its data and rules layers
   can be built in parallel with 002; its screen waits for 002).
3. **003 → 004 → 005 → 006 → 007**: feature parity with the Swift app.
4. **008** migration, run against production only after 003–007 are
   `implemented`.
5. **009** iOS, then **010** web.

## Decisions (resolved 2026-12-26)

| Spec | Question | Decision |
|---|---|---|
| 000 | Bundle id | Keep `com.topweight.app` (same App Store record) |
| 000 | Android in v1? | Builds, no store launch |
| 001 | Email verification? | No — sign in right after registering |
| 001 | Sign in with Apple? | Built in spec 001 |
| 008 | Who has data in Supabase? | Only the author's family — no announcement needed |
| 008 → 012 | Supabase had no data (0 accounts, checked 2026-12-30) | The new app imports each phone's old on-device store itself (spec 012) |

## Workflow

1. Draft a spec: requirements, data model, Given/When/Then acceptance
   criteria, and a Verification plan mapping each criterion to a test layer.
2. Discuss and revise it in place until it's `approved`.
3. Write the tests the Verification plan calls for and confirm they fail.
   Only then implement, moving the spec to `implemented` once every
   criterion's test passes.
4. Mark `verified` once it's been checked on the running app.
