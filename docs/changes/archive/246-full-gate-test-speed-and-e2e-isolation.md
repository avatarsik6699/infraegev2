# CHANGE 246 — Full Gate test speed, deterministic E2E isolation, and cached Bank/Prettier

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `246` |
| Slug | `full-gate-test-speed-and-e2e-isolation` |
| Title | Full Gate test speed, deterministic E2E isolation, and cached Bank/Prettier |
| Status | `archived` |
| Branch | `feature/246-full-gate-test-speed-and-e2e-isolation` |

---

## Goal

Eliminate the root cause of 38-second hangs and `net::ERR_CONNECTION_CLOSED` console flakes in Playwright E2E runs (`https://sre.infraege.ru/track.js` external network calls during local/CI browser tests), slash `pytest -m pure` runtime (~10 min → seconds) by caching the parsed canonical `Bank` instead of re-parsing the 16+ MB `bank.json` 400+ times, and accelerate the `format` gate (~43s → ~2s warm) with Prettier's content-hashed cache.

---

## Backlog

### Frontend / E2E
- [x] `F1` Stub `https://sre.infraege.ru/**` at the network layer inside `apps/web/e2e/fixtures.ts`'s `page` fixture (`200 OK`, empty JS) so Playwright E2E runs never stall 38s on external TCP timeouts, never fail `expectCleanConsole` on external monitoring outages, and never pollute production analytics while keeping public-page `<script>` DOM assertions intact — _Depends on:_ —
- [x] `F2` Scope `locator("[data-result-progress]:visible")` in `apps/web/e2e/pages/topic-lesson.page.ts` so Playwright strict mode targets the single breakpoint-visible `LessonProgressPanel` introduced by Change 243's CSS-only SSR hydration fix — _Depends on:_ —
- [x] `F3` Enable `test.describe.configure({ mode: "parallel" })` in read-only `apps/web/e2e/shared-reading.spec.ts` so its 142 independent lesson checks fan out across workers instead of running serially on 1 worker (7.3m → ~2.5m) — _Depends on:_ F1
- [x] `F4` Pass `--timeout-keep-alive 65` to the E2E Uvicorn server in `apps/web/playwright.config.ts` (preventing Node `undici` ↔ Uvicorn 5s keep-alive `ECONNRESET` 500s under parallel SSR workers) and move `limitOption.click({ timeout: 2_000 })` inside the `toPass` retry in `apps/web/e2e/pages/minimal-application.page.ts` so sort re-renders closing the dropdown retry cleanly instead of stalling 45s — _Depends on:_ F3
- [x] `F5` Make `accountIdentity` generate a unique per-run email in `apps/web/e2e/fixtures.ts` (preventing silent `202` anti-enumeration `ENOENT` on `mailbox.json` when `playwright.account` and `playwright.billing` run against the same seeded `infraege-full-gate` DB) and set `workers: 1` in `apps/web/playwright.billing.config.ts` so specs sharing one synthetic `mailbox.json` cannot race — _Depends on:_ F1

### Backend / Tests
- [x] `B1` Add `@functools.cache def canonical_bank() -> Bank` in `apps/api/tests/bank_fixture.py` and replace uncached `Bank.model_validate_json(...)` calls across all 29 pure/DB test modules (`test_course_*_bank.py`, `test_task_*_bank.py`, `test_topic_bank_files.py`, `test_billing.py`, `test_minimal_bank.py`, `conftest.py`), using `.model_copy(deep=True)` wherever a test mutates the `Bank` instance — _Depends on:_ —

### Tooling
- [x] `I1` Enable `--cache --cache-strategy content --cache-location .prettiercache` on `format:check` in root `package.json`, add `.prettiercache` to `.gitignore`, and document it alongside `.eslintcache` in `scripts/clean-local-artifacts.sh` — _Depends on:_ —

### Verification
- [x] `T1` Run the complete Full Gate (static groups, operations/host contracts, isolated `infraege-full-gate` bootstrap/migrations/seed, web build + `paid-leak`, full Vitest, full `pytest`, full Playwright E2E including `account`, `billing`, `production-smoke`, and `make clean`) and record before/after timings — _Depends on:_ F1, B1, I1

---

## Files

### Create / modify
~~~
docs/changes/246-full-gate-test-speed-and-e2e-isolation.md
.gitignore
package.json
scripts/clean-local-artifacts.sh
apps/web/playwright.config.ts
apps/web/playwright.billing.config.ts
apps/web/e2e/fixtures.ts
apps/web/e2e/pages/minimal-application.page.ts
apps/web/e2e/pages/topic-lesson.page.ts
apps/web/e2e/shared-reading.spec.ts
apps/api/tests/bank_fixture.py (create)
apps/api/tests/conftest.py
apps/api/tests/test_billing.py
apps/api/tests/test_minimal_bank.py
apps/api/tests/test_course_excel_bank.py
apps/api/tests/test_course_python_bank.py
apps/api/tests/test_topic_bank_files.py
apps/api/tests/test_task_*_bank.py (25 files)
~~~

### Do NOT touch
- Production application runtime code (`apps/api/app/`, `apps/web/src/`)
- `infra/` and `apps/api/migrations/`
- `docs/SPEC.md`

---

## Contracts

All production runtime behavior, HTML output (including `<script src="https://sre.infraege.ru/track.js">` on public pages), OpenAPI contracts, and test assertions remain unchanged; tests only gain deterministic network isolation and cached fixture parsing.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Full Gate + Release Gate before pushing `main` to `origin/main`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| working tree (246) | `format`, `web-lint`, `web-typecheck`, `api-lint`, `api-typecheck`, `python-format`, `docs-links` | PASS (7/7) | 87.6 |
| working tree (246) | `uv run pytest -m pure` (560/560; before: 585.7s) | PASS | 37.7 |
| working tree (246) | Full `uv run pytest` (606/606 pure+DB; before: ~1140s) | PASS | 519.5 |
| working tree (246) | Full `pnpm --filter web test:e2e` (268/268; before: ~1560s / 17 fails) | PASS | 474.0 |
| working tree (246) | `playwright.account` (1/1), `playwright.billing` (4/4), `web build` + `check-paid-leak.mjs`, `test:browser:production:once` (6/6) | PASS | 258.0 |
| `98b3183d` + 246 | Static 14/14, ops/Nginx bash 13/13, host Python 124/124, `validate:content`, Vitest 84/84, `infraege-full-gate` `242_01` bootstrap/seed, `make clean` | PASS | — |

---

## Implementation Notes

None

---

## Commit Message

```
perf(change-246): stub external tracker in E2E fixtures, cache canonical Bank in pytest, and enable Prettier content cache
```
