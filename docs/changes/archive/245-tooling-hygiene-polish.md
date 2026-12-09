# CHANGE 245 — Tooling AST upgrade, stand retirement, backend ASGI/pool polish, and frontend cleanup

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `245` |
| Slug | `tooling-hygiene-polish` |
| Title | Tooling AST upgrade, stand retirement, backend ASGI/pool polish, and frontend cleanup |
| Status | `archived` |
| Branch | `feature/245-tooling-hygiene-polish` |

---

## Goal

Upgrade `scripts/practice-registry.mjs` and `scripts/lib/lesson-sources.mjs` from fragile regex parsing to the TypeScript AST compiler API while generating lightweight `sectionLabels` into `topic-outlines.gen.ts` and `course-lesson-outlines.gen.ts` (allowing `getPracticeTask` to avoid loading full `.lesson.tsx` React trees on the server and eliminating two duplicated 25-topic maps). Retire unused archived stand JS files (`runblock.js`, `sheetblock.js`, `sheet_eval.js`), harden backend middleware/health/config (pure ASGI middleware, `X-Request-ID` validation, pooled `/health/ready`, graceful `_mail_tasks` drain, production `AUTH_CSRF_SECRET` validation), flatten high-specificity CSS in `action-link.module.css`, and prune verified unused internal runtime exports in `apps/web/src/`.

---

## Backlog

### Tooling / Scripts
- [x] `I1` Replace regex extraction in `scripts/lib/lesson-sources.mjs` and `scripts/practice-registry.mjs` with TypeScript AST parsing (`typescript`), emit `sectionLabels` (`Record<string, string>`) into `topic-outlines.gen.ts` and `course-lesson-outlines.gen.ts` plus `topic-subtopic-facts.gen.ts`, update `LessonContent.Outline` / `CourseTypes.LessonOutline` types, regenerate outlines & `apps/api/practice-registry.json`, and verify `sectionLabels` in `apps/web/tests/lesson-outlines.test.ts` — _Depends on:_ —
- [x] `I2` Retire unused archived stand JS files (`scripts/lesson_design/sheet_eval.js`, `scripts/lesson_design/sheetblock.js`, `scripts/lesson_design/runblock.js`) and remove the dead `scripts()` helper from `scripts/lesson_design/sheetblock.py` and dead `RUN_JS` constant from `scripts/lesson_design/runblock.py` — _Depends on:_ —

### Backend
- [x] `B1` Reuse pooled `request_engine(request, settings.database_url, role="infraege_runtime")` in `apps/api/app/modules/health/api.py` instead of creating/disposing a `NullPool` engine per `/health/ready` probe (keeping `check_database()` compatible for direct callers) — _Depends on:_ —
- [x] `B2` Convert `RequestContextMiddleware` and `ErrorLoggingMiddleware` in `apps/api/app/core/middleware.py` to pure ASGI middleware classes with `X-Request-ID` validation/sanitization (`^[A-Za-z0-9._-]{1,64}$`), and await pending `_mail_tasks` on shutdown via `drain_mail_tasks()` in `apps/api/app/modules/billing/mail.py` and `apps/api/app/main.py` — _Depends on:_ —
- [x] `B3` Add `task_files_dir` and production `auth_csrf_secret` length/presence validation (≥ 32 chars) to `apps/api/app/core/config.py`, and use `settings.task_files_dir` fallback in `apps/api/app/modules/practice/api.py` — _Depends on:_ —

### Frontend
- [x] `F1` Remove dynamic `outline.load()` calls from `apps/web/src/widgets/practice-task/api/get-practice-task.ts` by resolving topic subtopics and section labels directly from `topic-outlines.gen.ts` and `course-lesson-outlines.gen.ts` — _Depends on:_ I1
- [x] `F2` Derive `subtopicFacts` in `apps/web/src/entities/topic-catalog/topic-catalog.ts` (via generated `shared/config/topic-subtopic-facts.gen.ts`, respecting FSD layer boundaries) and `firstTopicSubtopicByRouteSlug` in `apps/web/e2e/pages/minimal-application.page.ts` (via `topic-outlines.gen.ts`) instead of maintaining two hardcoded 25-entry maps — _Depends on:_ I1
- [x] `F3` Flatten `[0,8,0]` selector chains in `apps/web/src/shared/components/action-link/action-link.module.css` using `:where(...)`, and prune verified unused internal runtime exports flagged by Fallow in `apps/web/src/` (keeping documented public component/lesson-pattern APIs intact) — _Depends on:_ —

### Other
- [x] `T1` Add focused tests (`test_change_245_polish.py` for ASGI middleware/`X-Request-ID`, pooled health check, production `AUTH_CSRF_SECRET` validation, `drain_mail_tasks`; `lesson-outlines.test.ts` for `sectionLabels`; `practice-registry.mjs --check`; `sheet_eval_test.py`) and run all affected gates + Playwriter + `make clean` — _Depends on:_ I1, I2, B1, B2, B3, F1, F2, F3

---

## Files

### Create / modify
~~~
docs/changes/245-tooling-hygiene-polish.md
scripts/lib/lesson-sources.mjs
scripts/practice-registry.mjs
scripts/lesson_design/runblock.py
scripts/lesson_design/sheetblock.py
scripts/lesson_design/sheet_eval.js (delete)
scripts/lesson_design/sheetblock.js (delete)
scripts/lesson_design/runblock.js (delete)
apps/api/practice-registry.json
apps/api/app/core/config.py
apps/api/app/core/middleware.py
apps/api/app/main.py
apps/api/app/modules/billing/mail.py
apps/api/app/modules/health/api.py
apps/api/app/modules/practice/api.py
apps/api/tests/test_change_245_polish.py (create)
apps/web/src/entities/lesson/lib/define-lesson.types.ts
apps/web/src/entities/lesson/content/topic-outlines.gen.ts
apps/web/src/entities/course/course.types.ts
apps/web/src/entities/course/content/course-lesson-outlines.gen.ts
apps/web/src/entities/topic-catalog/topic-catalog.ts
apps/web/src/entities/practice-task/api/load-practice-tasks.server.ts
apps/web/src/entities/practice-task/index.ts
apps/web/src/features/account/model/account-api.ts
apps/web/src/widgets/practice-task/api/get-practice-task.ts
apps/web/src/shared/config/topic-subtopic-facts.gen.ts (create)
apps/web/src/shared/components/action-link/action-link.module.css
apps/web/src/shared/components/learning-content/code-runner/code-runner.tsx
apps/web/src/shared/components/learning-content/fill-sandbox/fill-sandbox.tsx
apps/web/src/shared/components/learning-content/fill-sandbox/index.ts
apps/web/src/shared/components/learning-content/formula-block/formula-layout.ts
apps/web/src/shared/components/learning-content/formula-block/index.ts
apps/web/src/shared/components/learning-content/mask-sandbox/mask-segment.ts
apps/web/src/shared/components/learning-content/mask-sandbox/index.ts
apps/web/src/shared/components/learning-content/path-builder/path-rules.ts
apps/web/src/shared/components/learning-content/path-builder/index.ts
apps/web/src/shared/components/learning-content/sheet-block/sheet-model.ts
apps/web/src/shared/components/learning-content/sheet-block/index.ts
apps/web/src/shared/lib/sheet-eval/sheet-eval.ts
apps/web/src/shared/lib/sheet-eval/index.ts
apps/web/e2e/pages/minimal-application.page.ts
apps/web/tests/course-overview.test.tsx
apps/web/tests/lesson-outlines.test.ts
apps/web/tests/lesson-content-test-utils.tsx
~~~

### Do NOT touch
- `infra/nginx/` (shipped in Change 241)
- `apps/api/migrations/` (no schema changes in Change 245)
- `docs/runbooks/lesson-pipeline.md` (architect-owned runbook)
- `docs/SPEC.md` (no product/spec-level contract changes)

---

## Contracts

See `docs/SPEC.md`, `docs/FRONTEND.md`, and `docs/STACK.md`. Public HTTP API contracts (`apps/api/openapi.json`) and UI routes/behaviors remain unchanged.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Run all affected `gate.py` groups (`format`, `python-format`, `web-lint`, `web-typecheck`, `api-lint`, `api-typecheck`, `api-contract`, `paid-leak`, `docs-links`), `node scripts/practice-registry.mjs --check`, `python3 -m unittest scripts.tests.sheet_eval_test`, focused pytest + Vitest suites, `python-lsp` + `typescript-lsp`, `make dev`, Playwriter desktop + mobile check, and `make clean`.

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `57a8b3ca` (working tree) | All 13 affected `gate.py` groups (`format`, `python-format`, `tooling-lint`, `web-lint`, `web-typecheck`, `api-lint`, `api-typecheck`, `host-ruff`, `host-python`, `docs-links`, `lesson-media`, `api-contract`, `paid-leak`) | PASS | 121.6s |
| `57a8b3ca` (working tree) | `practice-registry.mjs --check`, `validate-content-links.mjs` (8,191 tasks / 25 topics / 46 course lessons), `sheet_eval_test` + `site_media_test` (49 tests), `python-lsp` (0 issues) | PASS | 1.9s |
| `57a8b3ca` (working tree) | pytest (`test_change_245_polish`, `test_tasks_api`, `test_practice_health`: 171 tests) + Vitest (`lesson-outlines`, `topic-catalog`, `practice-detail`, `excel-course-blocks`, `sheet-eval`, `course-overview`: 70 tests) | PASS | 7.2s |
| `57a8b3ca` (working tree) | `make dev` (`/health/ready` 2.27–2.45 ms pooled) + Playwriter desktop (`1440×900`) & mobile (`390×844`) on `/`, `/ege`, `/practice`, `/practice/<id>`, `/courses/excel/list-i-yacheyka` (`pageErrors=[]`, `badHttp=[]`, `mobileOverflow=false`) + `X-Request-ID` live check + `make clean` | PASS | 48.0s |

---

## Implementation Notes

- Kept `src/routes/**/*.tsx` `@typescript-eslint/no-unsafe-{assignment,member-access}` exemptions in `apps/web/eslint.config.js` because TanStack Router's generated route module augmentation is still not fully resolved by `typescript-eslint`'s `projectService` (while `tsc --noEmit` strictly checks every route).
- Kept shared UI component `export type { *Types }` barrel re-exports and documented lesson-authoring components (`Mistake`, `Procedure`, `WorkedExample`, `LessonSectionHeading`, `ChoiceChips`) intact while pruning internal unused runtime exports.

---

## Commit Message

```
refactor(change-245): upgrade practice-registry to TypeScript AST, retire stand JS, harden ASGI/health/config, and prune web dead code
```
