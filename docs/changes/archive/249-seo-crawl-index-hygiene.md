# CHANGE 249 — SEO Crawlability, Index Hygiene & Sitemap Quality

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `249` |
| Slug | `seo-crawl-index-hygiene` |
| Title | SEO Crawlability, Index Hygiene & Sitemap Quality |
| Status | `archived` |
| Branch | `feature/249-seo-crawl-index-hygiene` |

---

## Goal

Eliminate the technical crawl, indexing, and sitemap defects uncovered in the 2026-12-09 Google Search Console, Yandex Webmaster, and codebase audit (`docs/SPEC.md` §8.2 SEO, §9 step 7.1). Removing 5,187 unexplained KEGE tasks from the sitemap (`noindex,follow` while keeping them fully solvable), unblocking task statement images in `robots.txt`, raising the Nginx crawl budget for `/practice*`, fixing trailing-slash redirects, preserving hydrated task links, and caching sitemaps with `<lastmod>` stops site-wide quality dilution and crawl-budget waste before the FIPI-2027 alignment and semantic metadata changes.

---

## Backlog

### Backend
- [x] `B1` Filter `sitemap_index` and `sitemap_page` in `apps/api/app/modules/practice/catalog.py` to include only `catalog_visible`, non-archived tasks that have a non-empty `hint` or `explanation` in `TaskRecord.content` (zero migrations; works on `infraege_runtime`), and return per-partition `last_modified` (`max(updated_at)`) in `SitemapIndex` — _Depends on:_ —
- [x] `B2` Update `apps/api/app/modules/practice/api.py`: emit `X-Robots-Tag: noindex` on `GET /api/tasks/{task_id}/files/{usage_id}` when `usage.purpose != "image"` (so images stay indexable/renderable while `.xlsx`/`.txt` attachments stay out of search index) and emit `Cache-Control: public, max-age=3600` on `GET /api/task-sitemap-index` and `GET /api/task-sitemap` — _Depends on:_ B1
- [x] `B3` Regenerate OpenAPI contract and TypeScript API types (`pnpm api:generate` and verify `pnpm api:check`) if `SitemapIndex` schema changes — _Depends on:_ B1, B2
- [x] `B4` Add focused backend pytest coverage in `apps/api/tests/test_minimal_bank.py` (or dedicated practice sitemap/file test) proving unexplained tasks are excluded from sitemap, explained/hinted tasks are included with `last_modified`, sitemap endpoints return `public, max-age=3600`, and non-image task files return `X-Robots-Tag: noindex` while images omit it — _Depends on:_ B1, B2

### Infra
- [x] `I1` Move public HTML practice routes (`~^/practice(?:/|$)`) from `practice_reads` (`120r/m`) to `page_reads` (`600r/m`) in `infra/nginx/snippets/practice-read-zone.conf`, keeping `/api/tasks/*` and `/_serverFn` in `practice_reads` — _Depends on:_ —
- [x] `I2` Add single-hop `301` trailing-slash normalization for non-root HTML paths (excluding `/api/` and `/assets/`) in `infra/nginx/conf.d/infraege.prod.conf` and `infra/nginx/conf.d/infraege.conf`, and verify with Nginx config/contract tests — _Depends on:_ —

### Frontend
- [x] `F1` Extend `pageHead.create` in `apps/web/src/shared/lib/seo/page-head.ts` to support explicit `robots` directives (`"index,follow" | "noindex,follow" | "noindex,nofollow"`) and add optional `rel` prop support to `ActionLink` (`apps/web/src/shared/components/action-link/`) — _Depends on:_ —
- [x] `F2` Update `apps/web/src/routes/robots[.]txt.ts`: add `Allow: /api/tasks/*/files/` ahead of `Disallow: /api/` and expand Yandex `Clean-param` to cover `returnTo&from&plan&utm_source&utm_medium&utm_campaign&utm_content&utm_term&q&topics&sort&limit&skill&exam_number&difficulty&page` — _Depends on:_ —
- [x] `F3` Update sitemap generation (`apps/web/src/pages/site-discovery/api/sitemaps.server.ts`, `apps/web/src/routes/sitemap-practice.$page.ts`): emit `Cache-Control: public, max-age=3600` on 200 responses (keep `no-store` on 404/503), emit `<lastmod>` on `sitemap-static.xml` entries and `<sitemapindex>` children, and support `.xml` suffix for practice partitions (`/sitemap-practice/1.xml` with `301` from `/sitemap-practice/1`) — _Depends on:_ B3
- [x] `F4` Fix trailing-slash internal links (`to="/ege"` and `to="/courses"` without trailing slash) in `apps/web/src/widgets/public-header/public-header.tsx` and `apps/web/src/pages/foundation/foundation-page.tsx`, refresh stale home copy ("Остальные темы появятся позже" when 25/25 are published), and add compact index links to all 25 EGE topics from `/` within `DESIGN.md` — _Depends on:_ —
- [x] `F5` Update `/practice` catalog & pagination crawlability (`apps/web/src/pages/practice-catalog/components/practice-catalog-row.tsx`, `apps/web/src/routes/practice.index.tsx`, `apps/web/src/entities/practice-task/`): keep a real `<a href="/practice/{id}">` link in the DOM after hydration without appending `?page=N` filter params to canonical task URLs, and switch paginated/filtered `/practice?...` routes from `noindex,nofollow` (canonical `/practice`) to `noindex,follow` with self-canonical — _Depends on:_ F1
- [x] `F6` Update `apps/web/src/routes/practice.$taskId.tsx`: emit `noindex,follow` for catalog-visible tasks that have neither `hint` nor `explanation` (keeping `index,follow` for tasks with `hint` or `explanation`, and `noindex,nofollow` for missing/locked/lesson-only tasks) — _Depends on:_ F1
- [x] `F7` Add `rel="nofollow"` to parameterized auth/paywall/OAuth links (`?returnTo=`, `?from=`, `/api/auth/providers/*`) in `PaywallGate`, `LockedTasks`, `PublicHeaderAccountNavigation`, and sign-in/register flows — _Depends on:_ F1
- [x] `F8` Fix paywall & legal SEO edge cases: render Russian skill labels (instead of raw English slugs) in `apps/web/src/features/paywall/ui/locked-tasks.tsx`, guard `pageHead.withPaidArticle` on `accessState.locks(access)` in topic/course lesson routes, and gate `/oferta` & `/vozvrat` indexability consistently with `offer?.billing` — _Depends on:_ F1
- [x] `F9` Update and add focused Vitest tests in `apps/web/tests/public-release.test.ts` (and related unit tests) covering `robots.txt`, sitemap headers/`<lastmod>`/`.xml`, `pageHead` robots modes, `PracticeCatalogRow` hydrated `<a href>`, unexplained task `noindex,follow`, Russian `LockedTasks` skills, and trailing-slash-free links — _Depends on:_ F2, F3, F4, F5, F6, F7, F8

### Other
- [x] `T1` Verify changed UI and HTML SEO tags in a real browser via Playwriter on `http://localhost:8080` (`/` 25-topic links & layout under `DESIGN.md`, `/practice` hydrated `<a href>`, `/practice/$taskId` explained vs unexplained robots meta, `/robots.txt`, `/sitemap.xml`, `/sitemap-static.xml`, `/ege/` 301 redirect, and clean console) — _Depends on:_ B4, I1, I2, F9

---

## Files

### Create / modify
~~~
docs/SPEC.md
docs/changes/249-seo-crawl-index-hygiene.md
apps/api/app/modules/practice/catalog.py
apps/api/app/modules/practice/api.py
apps/api/tests/test_minimal_bank.py
contracts/openapi.json
apps/web/src/shared/api/schema.ts
infra/nginx/snippets/practice-read-zone.conf
infra/nginx/conf.d/infraege.prod.conf
infra/nginx/conf.d/infraege.conf
apps/web/src/shared/config/site.ts
apps/web/src/shared/lib/seo/page-head.ts
apps/web/src/shared/components/action-link/action-link.tsx
apps/web/src/shared/components/guest-progress-lock/guest-progress-lock.tsx
apps/web/src/routes/robots[.]txt.ts
apps/web/src/pages/site-discovery/api/sitemaps.server.ts
apps/web/src/widgets/public-header/public-header.tsx
apps/web/src/widgets/public-header/public-header-account-navigation.tsx
apps/web/src/pages/foundation/foundation-page.tsx
apps/web/src/pages/foundation/foundation-page.module.css
apps/web/src/pages/course-overview/components/course-overview-progress.tsx
apps/web/src/pages/practice-catalog/components/practice-catalog-row.tsx
apps/web/src/pages/practice-catalog/practice-catalog-page.module.css
apps/web/src/pages/practice-task/components/locked-task-state.tsx
apps/web/src/pages/account/account-auth-flow.tsx
apps/web/src/pages/account/provider-links.tsx
apps/web/src/pages/checkout/checkout-page.tsx
apps/web/src/entities/practice-task/practice-catalog.ts
apps/web/src/routes/practice.index.tsx
apps/web/src/routes/practice.$taskId.tsx
apps/web/src/features/paywall/ui/paywall-gate.tsx
apps/web/src/features/paywall/ui/locked-tasks.tsx
apps/web/src/routes/ege_.$slug.$subtopic.tsx
apps/web/src/routes/ege_.$slug.praktika.tsx
apps/web/src/routes/courses_.$courseSlug.$lessonSlug.tsx
apps/web/src/routes/oferta.tsx
apps/web/src/routes/vozvrat.tsx
apps/web/tests/public-release.test.ts
apps/web/tests/site-discovery.test.ts
apps/web/tests/public-header.test.tsx
apps/web/tests/paywall.test.tsx
apps/web/tests/practice-inline-solving.test.tsx
apps/web/e2e/pages/public-discovery.page.ts
scripts/tests/practice-read-limit.test.sh
~~~

### Do NOT touch
- `apps/api/migrations/` (no database schema changes in Change 249)
- `content/practice-bank/bank.json` (task bank content and KEGE explanations are separate changes)
- `apps/web/src/entities/lesson/content/*.lesson.tsx` and `*.paid.*` (lesson content & FIPI-2027 alignment belong to subsequent changes)
- `apps/web/src/shared/config/lesson-publication.mjs` and `exam-topics.mjs` (topic titles/numbering belong to FIPI-2027 & Change 250)
- `apps/web/src/routes/__root.tsx` (cookieless `smotryashchiy` analytics stays unchanged per 2026-12-09 decision)
- `docs/changes/archive/`

---

## Contracts

See `docs/SPEC.md` §3–§4, §5–§7, §8.2 (SEO) and the Files list above. Do not hand-copy the
schema, endpoints, types, or env vars into this file — the codebase and `SPEC.md` are the source
of truth; this file only tracks what to build and what's left.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

None

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `3426e572` (working tree) | `format`, `python-format`, `web-lint`, `web-typecheck`, `shell-lint`, `api-lint`, `api-typecheck`, `docs-links`, `infra-config`, `api-contract` | PASS | 83.2 |
| `3426e572` (working tree) | Focused Vitest (6 files, 62 tests) | PASS | 7.5 |
| `3426e572` (working tree) | Focused pytest (`test_minimal_bank.py`, 2 tests, PG18) | PASS | 141.1 |
| `3426e572` (working tree) | Nginx contract (`scripts/tests/practice-read-limit.test.sh`) | PASS | ~6.0 |
| `3426e572` (working tree) | Playwriter desktop/mobile + `impeccable` detector + LSP diagnostics | PASS | — |

---

## Implementation Notes

None

---

## Commit Message

```
feat(change-249): SEO crawlability, index hygiene and sitemap quality
```
