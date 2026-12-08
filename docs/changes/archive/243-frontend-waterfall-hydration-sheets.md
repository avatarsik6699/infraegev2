# CHANGE 243 — Frontend waterfall removal, SSR hydration stability, and LiveSheet performance

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `243` |
| Slug | `frontend-waterfall-hydration-sheets` |
| Title | Frontend waterfall removal, SSR hydration stability, and LiveSheet performance |
| Status | `archived` |
| Branch | `feature/243-frontend-waterfall-hydration-sheets` |

---

## Goal

Remove unused `@tanstack/react-query` / `@tanstack/react-router-ssr-query` runtime overhead from the client bundle; deduplicate `GET /api/progress` on authenticated mount into a single shared request in `AppProviders`; parallelize lesson route loaders and unfreeze the root `billing` flag (`staleTime: 60_000`); eliminate mobile post-mount `useMediaQuery` remounting of `LessonProgressPanel` using CSS breakpoints (`FRONTEND.md §6`); return HTTP 403 for locked tasks in `getPracticeTask` and mark rejected `lazyValue` promises properly; and optimize `LiveSheet` / `sheet-eval` to avoid per-keystroke formula re-tokenization, `<td>` DOM unmounting, and per-call `new RegExp` allocation.

---

## Backlog

### Frontend
- [x] `F1` Remove unused `@tanstack/react-query` and `@tanstack/react-router-ssr-query` from `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/router.tsx`, `apps/web/src/routes/__root.tsx`, `apps/web/src/app/index.ts`, delete `apps/web/src/app/lib/query-client.ts`, simplify `apps/web/tests/render.tsx` and `apps/web/tests/client-foundation.test.tsx`, and update `docs/STACK.md` — _Depends on:_ —
- [x] `F2` Deduplicate `GET /api/progress` by fetching once per `accountId` in `AccountScopedProviders` (`apps/web/src/app/providers/app-providers.tsx`) and feeding both `LessonProgressProvider` and `PracticeProgressProvider` (preserving standalone self-fetch fallback for unit tests and consistent `"guest"` status in `practice-progress.ts`) — _Depends on:_ —
- [x] `F3` Parallelize `lazyValue.preload(outline.load)` with server RPCs in `routes/ege_.$slug.$subtopic.tsx`, `routes/ege_.$slug.praktika.tsx`, and `routes/courses_.$courseSlug.$lessonSlug.tsx`; change `__root.tsx` `staleTime` from `Infinity` to `60_000` — _Depends on:_ F1
- [x] `F4` Replace post-mount `useMediaQuery("(max-width: 72rem)")` remounting of `LessonProgressPanel` in `course-lesson-page.tsx` and `topic-lesson-frame.tsx` with pure CSS media-query visibility (`.railProgress` / `.pageProgress` in `lesson-frame.module.css`) so mobile SSR/no-JS renders progress without hydration shift — _Depends on:_ —
- [x] `F5` Return HTTP `403` (instead of `503`) when `result.status === "locked"` in `widgets/practice-task/api/get-practice-task.ts` and mark `promise.status = "rejected"` + `promise.reason` on failure in `shared/lib/lazy-value.ts` — _Depends on:_ —
- [x] `F6` Optimize `LiveSheet` (`sheet-block.tsx` + `sheet-block.module.css`) and `sheet-eval.ts`: memoize `framesOf` and `formulaLayout`, replace `<td key=...>` remounting with stable `key={addr}` + alternating `data-changed="0"|"1"` CSS keyframes, and reuse module-level `TOKEN` RegExp in `tokenize()` — _Depends on:_ —

### Other
- [x] `T1` Update affected Vitest suites (`topic-lesson-unavailable-practice.test.tsx`, `client-foundation.test.tsx`) and add focused tests verifying single `GET /api/progress` in `AppProviders`, `getPracticeTask` 403 on `"locked"`, `lazyValue` rejected status, and `LiveSheet` stable cell DOM / `tokenize()` reuse — _Depends on:_ F1, F2, F3, F4, F5, F6

---

## Files

### Create / modify
~~~
docs/changes/243-frontend-waterfall-hydration-sheets.md
docs/STACK.md
pnpm-lock.yaml
apps/web/package.json
apps/web/src/app/index.ts
apps/web/src/app/lib/query-client.ts (delete)
apps/web/src/app/providers/app-providers.tsx
apps/web/src/router.tsx
apps/web/src/routes/__root.tsx
apps/web/src/routes/ege_.$slug.$subtopic.tsx
apps/web/src/routes/ege_.$slug.praktika.tsx
apps/web/src/routes/courses_.$courseSlug.$lessonSlug.tsx
apps/web/src/features/lesson-progress/lesson-progress-provider.tsx
apps/web/src/features/lesson-progress/lesson-progress.types.ts
apps/web/src/features/practice-progress/practice-progress-provider.tsx
apps/web/src/features/practice-progress/model/practice-progress.ts
apps/web/src/pages/course-lesson/course-lesson-page.tsx
apps/web/src/pages/course-lesson/course-lesson.module.css
apps/web/src/pages/topic-lesson/topic-lesson-frame.tsx
apps/web/src/pages/topic-lesson/topic-lesson.module.css
apps/web/src/shared/styles/lesson-frame.module.css
apps/web/src/shared/lib/lazy-value.ts
apps/web/src/shared/lib/sheet-eval/sheet-eval.ts
apps/web/src/shared/components/learning-content/sheet-block/sheet-block.tsx
apps/web/src/shared/components/learning-content/sheet-block/sheet-block.module.css
apps/web/src/widgets/practice-task/api/get-practice-task.ts
apps/web/tests/render.tsx
apps/web/tests/client-foundation.test.tsx
apps/web/tests/topic-lesson-unavailable-practice.test.tsx
apps/web/tests/excel-course-blocks.test.tsx
~~~

### Do NOT touch
- `apps/api/` (shipped in Change 242; further decoupling in Change 244)
- `infra/nginx/` (shipped in Change 241)
- `docs/SPEC.md` (no product/spec-level contract changes)

---

## Contracts

See `docs/SPEC.md` §5 and `docs/FRONTEND.md` §2–§6 and the Files list above. Do not hand-copy the schema, endpoints, types, or env vars into this file — the codebase and `SPEC.md` are the source of truth; this file only tracks what to build and what's left.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Run `web-lint`, `web-typecheck`, `paid-leak` (`pnpm --filter web build && node scripts/check-paid-leak.mjs`), focused Vitest suites, `typescript-lsp`, live `make dev`, and Playwriter desktop + mobile verification (checking network tab for single `/api/progress` and mobile lesson progress rendering).

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `4d00eea1` (working tree) | `format`, `web-lint`, `web-typecheck`, `paid-leak`, `docs-links`, `typescript-lsp` | PASS | 97.5s |
| `4d00eea1` (working tree) | Vitest (`app-providers-progress`, `client-foundation`, `topic-lesson-unavailable-practice`, `excel-course-blocks`, `topic-lesson-levels`, `course-navigation`, `practice-detail`, `practice-inline-solving`: 58 tests) | PASS | 4.6s |
| `4d00eea1` (working tree) | `make dev` rebuilt web + Playwriter desktop (`1440×900`) & mobile (`390×844`) on `/ege/16-rekursiya`, `/courses/excel`, `/courses/excel/list-i-yacheyka` (0 errors), `make clean` | PASS | 102.0s |

---

## Implementation Notes

- Kept `AccountOverview` single-course (`python`) scope unchanged in this wave because adding multi-course account UI tiles is a product contract decision (`SPEC.md` / `FRONTEND.md §5`), not a pure optimization.
- Removed `@tanstack/react-query` + `@tanstack/react-router-ssr-query` (0 call sites in `apps/web/src/`); client progress deduplication lives in `AccountScopedProviders` feeding the existing Zustand stores.

---

## Commit Message

```
perf(change-243): remove unused React Query, dedupe progress fetch, fix SSR hydration and LiveSheet
```
