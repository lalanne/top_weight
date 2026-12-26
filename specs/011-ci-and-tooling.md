# 011 — Continuous Integration, Lint & Format

**Status:** implemented (2026-12-26; criteria 1–5 pending a first CI run on GitHub)
**Depends on:** 000

## Purpose

The same fast-feedback setup as `cheap` (its specs 014 + 015): every PR
type-checks, lints, format-checks, runs unit tests and the emulator rules
tests, and builds the web bundle. No secrets and no real Firebase project in
CI. Built alongside the scaffold, so every later spec lands with CI already
in place.

## Requirements

- GitHub Actions workflow `.github/workflows/ci.yml`, on `pull_request` to
  `main` and `push` to `main`, read-only token, per-ref concurrency with
  cancel-in-progress, a timeout on every job.
- Jobs: `static-analysis` (`tsc --noEmit`), `lint` (`eslint . --max-warnings 0`),
  `format-check` (`prettier --check .`), `web-export` (placeholder
  `EXPO_PUBLIC_*` values), then `unit` (`jest --coverage`, coverage
  uploaded as an artifact), then `rules` (`npm run test:rules` on the
  emulator, `demo-top-weight` project id).
- A shared setup action `.github/actions/setup` (Node + `npm ci` cache).
- ESLint (`eslint-config-expo` + `eslint-config-prettier`), Prettier,
  Husky + lint-staged pre-commit, with the same configs as `cheap`.
- A PR template with a "Spec / criteria covered" section.

## Acceptance criteria

1. **Given** a PR with a type error, **then** `static-analysis` fails.
2. **Given** a PR with a lint warning or a formatting difference, **then**
   `lint` / `format-check` fails.
3. **Given** a PR with a failing Jest test, **then** `unit` fails. Given a
   rules regression, `rules` fails.
4. **Given** a PR that breaks the web bundle, **then** `web-export` fails.
5. **Given** CI runs, **then** no job reads a secret or contacts a real
   Firebase project.
6. **Given** a commit with unformatted staged files, **then** the
   pre-commit hook formats or rejects them.

## Verification plan

Workflow runs on the scaffold PR, plus one deliberately broken commit per
job (reverted), recorded in Verification results. Tooling tests in
`src/tooling/__tests__/`, as in `cheap`.

## Verification results

Scaffold commit, 2026-12-26, run locally in a Linux container (Node 22):

- `npx tsc --noEmit` clean; `npm run lint` clean (0 warnings);
  `npm run format:check` clean.
- `npm test`: 27 tests pass. `src/tooling/__tests__/` covers the ESLint
  and Prettier configs, the CI lint job's place before `unit`, and the
  Husky + lint-staged wiring (criteria 2, 6). It also checks that
  `site/`, `legal/`, `supabase/` are excluded from Prettier: the first
  `prettier --write .` here reformatted the hand-written HTML in `site/`
  and `legal/`, which was reverted.
- `npm run test:rules`: 8 rules tests pass on the Firestore + Storage
  emulators (`demo-top-weight`). With the rules temporarily opened to
  everyone, 3 of them fail, so they do detect a leak (reverted).
- `npx expo export -p web` builds. The exported page renders in headless
  Chromium with no page errors.
- Not yet verified: the workflow itself on GitHub (criteria 1–5). No PR
  has been opened yet, so it hasn't run.
