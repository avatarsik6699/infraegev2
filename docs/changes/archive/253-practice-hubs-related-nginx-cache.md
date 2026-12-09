# CHANGE 253 — Хабы практики /practice/ege-$number, похожие задачи и Nginx proxy_cache

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `253` |
| Slug | `practice-hubs-related-nginx-cache` |
| Title | Хабы практики /practice/ege-$number, похожие задачи и Nginx proxy_cache |
| Status | `archived` |
| Branch | `feature/253-practice-hubs-related-nginx-cache` |

---

## Goal

Реализовать шаг 7.4 дорожной карты [SPEC §9](../../SPEC.md#9-roadmap):
1. Открыть 25 чистых посадочных хабов практики `/practice/ege-$number` (`ege-1` .. `ege-18`,
   `ege-19-21`, `ege-22` .. `ege-27`, с 301-редиректом `ege-19`/`20`/`21` → `ege-19-21`), правилом
   порога `≥ 5` публичных задач для `index,follow` (иначе `noindex,follow`), семантическими
   `<title>`/`<meta description>`, JSON-LD (`BreadcrumbList` + `CollectionPage`) и включением
   индексируемых хабов в `sitemap-static.xml` и `/llms.txt`.
2. Добавить блок «Похожие задачи» и ссылку на хаб задания на странице `/practice/$taskId` для
   внутренней перелинковки и удержания.
3. Настроить безопасный Nginx `proxy_cache` для анонимного публичного HTML в production-конфиге
   (жёсткий allowlist путей, обход при наличии session cookie / query string / не-GET / `Authorization` /
   `Set-Cookie` / `private` / `no-store`, сохранение security headers и изолированный Docker-тест).

---

## Backlog

### Frontend
- [x] `F1` Добавить модуль хабов `apps/web/src/entities/practice-task/practice-hubs.ts` (25 канонических хабов ЕГЭ, порог индексации `≥ 5`, резолвер с 301-алиасами `19`/`20`/`21` → `19-21`, `fetchPracticeFacets`) и экспортировать через `entities/practice-task/index.ts` — _Depends on:_ —
- [x] `F2` Реализовать маршрут `apps/web/src/routes/practice.ege-{$number}.tsx` и страницу `apps/web/src/pages/practice-catalog/practice-hub-page.tsx` (теория по теме, список задач, пагинация, навигация по 25 номерам ЕГЭ, порог `≥ 5` для `index,follow`, JSON-LD `BreadcrumbList` + `CollectionPage`) и добавить ссылки на хабы из `PracticeTopicGroup`, `sitemaps.server.ts` и `llms.server.ts` — _Depends on:_ F1
- [x] `F3` Добавить загрузку до 5 похожих задач того же номера ЕГЭ в `apps/web/src/widgets/practice-task/api/get-practice-task.ts` (с безопасным fallback и `Cache-Control` без лишнего `no-store` для анонимных публичных задач) и блок «Похожие задачи» + ссылку на хаб номера в `apps/web/src/pages/practice-task/` — _Depends on:_ F1
- [x] `F4` Обновить `Cache-Control` в `apps/web/src/pages/practice-catalog/api/get-practice-catalog.ts` (ставить `private, no-store` только при наличии session cookie или ошибке/невалидном фильтре) и добавить модульные тесты хабов, порога `≥ 5`, sitemap-хабов и «Похожих задач» (`apps/web/tests/practice-hubs.test.tsx`, `apps/web/tests/site-discovery.test.ts`) — _Depends on:_ F2, F3

### Infra
- [x] `I1` Добавить безопасный Nginx `proxy_cache` для анонимного публичного HTML в `infra/nginx/nginx.conf`, `infra/nginx/snippets/public-html-cache-maps.conf`, `infra/nginx/snippets/public-html-cache.conf` и `infra/nginx/conf.d/infraege.prod.conf` (жёсткий allowlist, обход при session cookie / query / non-GET, `proxy_cache_lock`, сохранение `security-headers.conf`) — _Depends on:_ —
- [x] `I2` Добавить изолированный Docker-тест `scripts/tests/public-html-cache.test.sh` (проверяет `MISS`→`HIT` на анонимном HTML, `BYPASS` при `kodumka_session` / query / `/account` / `/_serverFn/`, не-кеширование `private, no-store` и `Set-Cookie`, наличие security headers) — _Depends on:_ I1

### Other
- [x] `T1` Обновить статус шага 7.3 (shipped locally) и 7.4 (Change 253) в `docs/SPEC.md` §9 — _Depends on:_ F4, I2

---

## Files

### Create / modify
~~~
apps/web/src/entities/practice-task/practice-hubs.ts
apps/web/src/entities/practice-task/api/load-catalog.server.ts
apps/web/src/entities/practice-task/index.ts
apps/web/src/pages/practice-catalog/api/get-practice-catalog.ts
apps/web/src/pages/practice-catalog/components/practice-topic-group.tsx
apps/web/src/pages/practice-catalog/practice-hub-page.tsx
apps/web/src/pages/practice-catalog/practice-hub-page.module.css
apps/web/src/pages/practice-catalog/index.ts
apps/web/src/routes/practice.ege-{$number}.tsx
apps/web/src/routeTree.gen.ts
apps/web/src/widgets/practice-task/api/get-practice-task.ts
apps/web/src/pages/practice-task/components/related-practice-tasks.tsx
apps/web/src/pages/practice-task/practice-task-page.tsx
apps/web/src/pages/practice-task/practice-task-page.module.css
apps/web/src/pages/site-discovery/api/sitemaps.server.ts
apps/web/src/pages/site-discovery/api/llms.server.ts
apps/web/tests/practice-hubs.test.tsx
apps/web/tests/site-discovery.test.ts
infra/nginx/nginx.conf
infra/nginx/snippets/public-html-cache-maps.conf
infra/nginx/snippets/public-html-cache.conf
infra/nginx/conf.d/infraege.prod.conf
scripts/tests/public-html-cache.test.sh
docs/SPEC.md
~~~

### Do NOT touch
- Backend API (`apps/api`), схема БД, `content/practice-bank/bank.json`, уроки `*.lesson.tsx`.
- Build-time OG-карточки, кнопки «Поделиться» и IndexNow — отдельный Change 254.

---

## Contracts

See `docs/SPEC.md` §5, §6.1, §7, §9 (step 7.4), `docs/FRONTEND.md`, `DESIGN.md` and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Дополнительно к `python3 scripts/gate.py affected`:
- `pnpm --filter web exec vitest run tests/practice-hubs.test.tsx tests/site-discovery.test.ts tests/public-release.test.ts tests/seo-structured-data.test.ts`;
- `bash scripts/tests/public-html-cache.test.sh` и `bash scripts/tests/paid-gate.test.sh`;
- Playwriter на 1440px и 390px: `/practice/ege-10` (index,follow, 8 задач), `/practice/ege-27` (noindex,follow, 1 задача), `/practice/ege-19` (301 → `/practice/ege-19-21`), `/practice/task-10-pub-01` (блок «Похожие задачи» и ссылка на `/practice/ege-10`), `/sitemap-static.xml`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `4aaafdda` (working tree) | Critical Gate (`format`, `web-lint`, `web-typecheck`, `shell-lint`, `docs-links`, `infra-config`) | PASS | 66s |
| `4aaafdda` (working tree) | Focused Vitest (`practice-hubs`, `practice-detail`, `practice-inline-solving`, `site-discovery`, `public-release`, `seo-structured-data`: 36/36) | PASS | 5s |
| `4aaafdda` (working tree) | Nginx Docker contracts (`public-html-cache.test.sh`, `paid-gate.test.sh`, `auth-edge.test.sh`) | PASS | 8s |
| `4aaafdda` (working tree) | Playwriter 1440px/390px (`/practice/ege-10` index,follow, `/practice/ege-27` noindex,follow, `/practice/ege-19` → 301 `/practice/ege-19-21`, `/practice/task-10-pub-01` 5 похожих задач + ссылка на хаб, `/sitemap-static.xml` 24 хаба) | PASS | 11s |

---

## Implementation Notes

- В соответствии с конвенцией `infra/nginx/conf.d/infraege.conf` edge-кеширование HTML включено в `infraege.prod.conf` (в dev-стеке `infraege.conf` проксирует Vite без HTML-кеша для мгновенного HMR). Поведение production-кеша подтверждено изолированным Docker-тестом `scripts/tests/public-html-cache.test.sh`.
- В `public-html-cache.conf` повторно подключён `security-headers.conf`, чтобы `add_header X-Cache-Status` внутри `location /` не переопределял server-level заголовки безопасности (проверяется в `public-html-cache.test.sh`).

---

## Commit Message

```
feat(change-253): EGE practice hubs, related tasks, anonymous HTML Nginx cache
```
