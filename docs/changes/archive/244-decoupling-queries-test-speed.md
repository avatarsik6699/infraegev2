# CHANGE 244 — Decoupling, backend query & Argon2id optimization, fast PG18 test suite, and frontend hotspot cleanup

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `244` |
| Slug | `decoupling-queries-test-speed` |
| Title | Decoupling, backend query & Argon2id optimization, fast PG18 test suite, and frontend hotspot cleanup |
| Status | `archived` |
| Branch | `feature/244-decoupling-queries-test-speed` |

---

## Goal

Remove DB connection/lock stalls from Argon2id hashing and verification (`account/service.py`), eliminate redundant per-request queries and N+1 loops across practice/catalog/account/billing endpoints, break backend module circular dependencies and service→api inversions, speed up the PostgreSQL 18 test suite by hoisting container startup and bank seeding to session scope with fast per-module table resets, remove the static `bank.json` TypeScript import from E2E Page Objects, consolidate duplicate practice-task server wrappers, and decompose the high-complexity `AccountPage` hotspot.

---

## Backlog

### Backend
- [x] `B1` Move Argon2id `hash_password` / `verify_password` calls outside open DB transactions and `FOR UPDATE` row locks across `register`, `add_email_method`, `login`, `reauthenticate`, `reset_password`, and `delete_account` in `apps/api/app/modules/account/service.py` and `apps/api/app/modules/account/api.py`, preserving constant-time login, pre-hash token validation, and `FOR UPDATE` race safety — _Depends on:_ —
- [x] `B2` Eliminate redundant DB roundtrips and N+1 loops: single `TaskRecord` fetch per request across `practice/api.py`, `practice/readers.py`, `tasks/api.py`, `account/progress_api.py`, and `account/progress.py`; lightweight `readers.file`; lazy `Viewer.may_read_paid()` in `get_lesson` + set lookup for locked rows; no-op `commit()` & `device_of()` skip in `get_session`; empty-page short-circuit + skip unnecessary `COUNT(*)` + 30s TTL cache with invalidation in `practice/catalog.py`; batched queries in `restrictions.signals()`, `operator_export.operator_document()`, and `billing/service.remainder_receipts()` — _Depends on:_ —
- [x] `B3` Break circular imports and layer inversions: extract shared `StrictModel` to `apps/api/app/core/schemas.py`, extract shared session/CSRF/origin/DB dependencies to `apps/api/app/modules/account/deps.py`, extract `mail_paid` out of `billing/api.py` to `billing/mail.py`, remove unused `apps/api/app/core/exceptions.py`, and update `docs/STACK.md` — _Depends on:_ B1, B2
- [x] `B4` Speed up the pytest PG18 suite and fix test isolation/markers: add `apps/api/tests/conftest.py` with session-scoped PG18 container + bank seed and fast module-scoped table reset via `migration` role; add `pytestmark = pytest.mark.db` (and `@pytest.mark.pure` on pure tests) to `test_billing.py`, `test_devices_restrictions.py`, `test_account_lifecycle.py`, `test_operator_cli.py`; replace direct `settings.auth_fake_providers` mutation with `monkeypatch.setattr` — _Depends on:_ B2, B3

### Frontend
- [x] `F1` Replace static ES JSON import of `content/practice-bank/bank.json` in `apps/web/e2e/pages/minimal-application.page.ts` with a runtime `fs.readFileSync` + `JSON.parse` helper in `apps/web/e2e/support/practice-bank.ts` — _Depends on:_ —
- [x] `F2` Consolidate the 3 identical course-summary `createServerFn` wrappers into `apps/web/src/entities/practice-task/api/get-course-practice-summary.ts` (re-exported from `entities/practice-task/index.ts`), remove the redundant wrappers in `pages/course-overview`, `pages/course-lesson`, and `features/account`, and eliminate duplicate export names between `load-practice-tasks.server.ts` and `server-loaders.ts` — _Depends on:_ —
- [x] `F3` Decompose `apps/web/src/pages/account/account-page.tsx` into focused `FRONTEND.md`-compliant modules (`account-auth-flow.tsx` + `account-page.submit.ts`), separating the `"profile"` shell from the 6 auth/recovery modes while preserving all routes, DOM data attributes, and tests — _Depends on:_ F2

### Other
- [x] `T1` Add focused backend/frontend regression tests for Change 244 guarantees (Argon2id outside DB tx, `get_lesson` free-lesson lazy entitlement, `get_session` no-op commit skip, `catalog.facets` cache & invalidation, batched `signals`/`operator_document`/`remainder_receipts`, `pytest -m pure` without Docker) and run full affected gates + Playwriter verification — _Depends on:_ B1, B2, B3, B4, F1, F2, F3

---

## Files

### Create / modify
~~~
docs/changes/244-decoupling-queries-test-speed.md
docs/STACK.md
apps/api/app/core/exceptions.py (delete)
apps/api/app/core/schemas.py (create)
apps/api/app/modules/account/deps.py (create)
apps/api/app/modules/account/api.py
apps/api/app/modules/account/service.py
apps/api/app/modules/account/schemas.py
apps/api/app/modules/account/progress.py
apps/api/app/modules/account/progress_api.py
apps/api/app/modules/account/restrictions.py
apps/api/app/modules/account/operator_export.py
apps/api/app/modules/billing/mail.py (create)
apps/api/app/modules/billing/api.py
apps/api/app/modules/billing/jobs.py
apps/api/app/modules/billing/schemas.py
apps/api/app/modules/billing/service.py
apps/api/app/modules/entitlement/api.py
apps/api/app/modules/entitlement/service.py
apps/api/app/modules/practice/api.py
apps/api/app/modules/practice/catalog.py
apps/api/app/modules/practice/readers.py
apps/api/app/modules/practice/schemas.py
apps/api/app/modules/practice/service.py
apps/api/app/modules/tasks/api.py
apps/api/tests/conftest.py (create)
apps/api/tests/test_minimal_bank.py
apps/api/tests/test_billing.py
apps/api/tests/test_devices_restrictions.py
apps/api/tests/test_account_lifecycle.py
apps/api/tests/test_operator_cli.py
apps/api/tests/test_tasks_api.py
apps/api/tests/test_change_244_optimizations.py (create)
apps/web/e2e/support/practice-bank.ts (create)
apps/web/e2e/pages/minimal-application.page.ts
apps/web/src/entities/practice-task/api/get-course-practice-summary.ts (create)
apps/web/src/entities/practice-task/api/load-catalog.server.ts
apps/web/src/entities/practice-task/api/load-discovery.server.ts
apps/web/src/entities/practice-task/api/load-practice-tasks.server.ts
apps/web/src/entities/practice-task/api/server-loaders.ts
apps/web/src/entities/practice-task/index.ts
apps/web/tests/practice-task-parser.test.ts
apps/web/src/features/account/api/get-account-course-summary.ts (delete)
apps/web/src/features/account/index.ts
apps/web/src/pages/course-lesson/api/get-course-lesson-summary.ts (delete)
apps/web/src/pages/course-lesson/index.ts
apps/web/src/pages/course-overview/api/get-course-practice-summary.ts (delete)
apps/web/src/pages/course-overview/index.ts
apps/web/src/routes/account.tsx
apps/web/src/routes/courses.$courseSlug.tsx
apps/web/src/routes/courses_.$courseSlug.$lessonSlug.tsx
apps/web/src/pages/account/account-page.tsx
apps/web/src/pages/account/account-auth-flow.tsx (create)
apps/web/src/pages/account/account-page.submit.ts (create)
~~~

### Do NOT touch
- `infra/nginx/` (shipped in Change 241)
- `apps/api/migrations/` (no schema changes in Change 244)
- `scripts/practice-registry.mjs` and `scripts/lesson_design/` (scheduled for Wave 5 / Change 245)
- `docs/SPEC.md` (no product/spec-level contract changes)

---

## Contracts

See `docs/SPEC.md` §3–§6, `docs/FRONTEND.md`, and the Files list above. All public HTTP API contracts (`apps/api/openapi.json`) and UI routes/behaviors remain unchanged.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Run all affected `gate.py` groups (`format`, `python-format`, `api-lint`, `api-typecheck`, `api-contract`, `web-lint`, `web-typecheck`, `paid-leak`, `docs-links`), full `apps/api` pytest (`pytest -m pure` without Docker + full `pytest` verifying session-scoped PG18 speed and 100% pass), Vitest suites, `python-lsp` + `typescript-lsp`, `make dev`, Playwriter desktop + mobile smoke check, and `make clean`.

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `84ab0939` (working tree) | `format`, `python-format`, `web-lint`, `web-typecheck`, `paid-leak`, `docs-links` | PASS | 100.2s |
| `84ab0939` (working tree) | `api-lint`, `api-typecheck`, `api-contract`, `python-lsp`, `typescript-lsp` | PASS | 11.6s |
| `84ab0939` (working tree) | `pytest -m pure` (555/555, no Docker) + `pytest -m db` (46/46 on 1 session PG18 container: `test_account_lifecycle`, `test_billing`, `test_change_244_optimizations`, `test_devices_restrictions`, `test_minimal_bank`, `test_operator_cli`) | PASS | — |
| `84ab0939` (working tree) | Vitest (`account-reauth`, `account-overview`, `account-dashboard`, `account-return-to`, `practice-task-parser`, `course-foundation`, `lesson-route-data`: 60 tests) | PASS | 22.2s |
| `84ab0939` (working tree) | `make dev` + Playwriter desktop (`1440×900`) & mobile (`390×844`) on `/`, `/ege`, `/practice`, `/sign-in`, `/register`, `/account`, `/courses/python`, `/courses/python/pervaya-programma` (`pageErrors=[]`, `badHttp=[]`, `mobileOverflow=false`) + `make clean` | PASS | 58.0s |

---

## Implementation Notes

- Keeping `sectionLabels` extraction for `getPracticeTask` (`widgets/practice-task/api/get-practice-task.ts`) for Wave 5 (`Change 245`) so it pairs cleanly with upgrading `scripts/practice-registry.mjs` from regex to TypeScript AST without regenerating outlines twice.

---

## Commit Message

```
refactor(change-244): decouple backend modules, optimize queries and Argon2id, speed up PG18 pytest, and clean frontend hotspots
```
