# CHANGE 252 — Семантические заголовки, метаданные, JSON-LD и /llms.txt

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `252` |
| Slug | `seo-metadata-jsonld-llms` |
| Title | Семантические заголовки, метаданные, JSON-LD и /llms.txt |
| Status | `archived` |
| Branch | `feature/252-seo-metadata-jsonld-llms` |

---

## Goal

Реализовать шаг 7.3 дорожной карты [SPEC §9](../../SPEC.md#9-roadmap): пересобрать `<title>` и
`<meta description>` на всех публичных страницах (главная, `/ege`, 25 тем ЕГЭ — подтемы и `/praktika`,
`/courses`, страницы курсов и их уроков, `/practice`, `/practice/$taskId`, `/pricing`) под реальный
поисковый спрос с номерами заданий ЕГЭ; добавить полную разметку JSON-LD (`WebSite` + `SearchAction`,
`BreadcrumbList`, `CollectionPage`, `Course`, `LearningResource`/`Article` с корректным paywall-сигналом
без клоакинга, `Product`/`Offer` на `/pricing`); опубликовать `/llms.txt` для AI-поиска; и добавить
публичный мета-анонс состава (разделы, самопроверка, задачи, результаты темы) на закрытых `/praktika`
без утечки платного текста.

---

## Backlog

### Frontend
- [x] `F1` Расширить `apps/web/src/shared/lib/seo/page-head.ts` (и утилиты обрезки описаний) фабриками JSON-LD: `WebSite` с `SearchAction`, `BreadcrumbList`, `CollectionPage`, `Course`, `LearningResource`/`Article` (с полями `inLanguage`, `dateModified`, `image`, `educationalLevel`, `learningResourceType`, `teaches`, `isAccessibleForFree` и `hasPart` `.paywall` строго при активном гейте) и `Product`/`Offer` для тарифов — _Depends on:_ —
- [x] `F2` Пересобрать `<title>`, `<meta description>` и JSON-LD на `/`, `/ege`, `/ege/$slug/$subtopic`, `/ege/$slug/praktika`, `/courses`, `/courses/$courseSlug`, `/courses/$courseSlug/$lessonSlug`, `/practice`, `/practice/$taskId` и `/pricing` (включая номера заданий ЕГЭ в заголовках и описаниях тем, подтем, `/praktika` и задач практики) — _Depends on:_ F1
- [x] `F3` Добавить публичный мета-анонс состава на закрытых страницах `/ege/$slug/praktika` в `apps/web/src/pages/topic-lesson/` (список разделов из `paidPractice.sections`, число вопросов самопроверки, число смешанных задач и `learningOutcomes` темы без раскрытия платного текста и без нарушения `paid-leak`) — _Depends on:_ —
- [x] `F4` Реализовать динамический маршрут `/llms.txt` (`apps/web/src/pages/site-discovery/api/llms.server.ts` и `apps/web/src/routes/llms[.]txt.ts`, `Content-Type: text/plain; charset=utf-8`, `Cache-Control: public, max-age=3600`) со структурированным каталогом всех 25 тем ЕГЭ-2027, курсов Python и Excel, раздела `/practice` и ссылок на `/sitemap.xml` — _Depends on:_ —
- [x] `F5` Добавить и обновить модульные тесты метаданных, JSON-LD, `/llms.txt` и мета-анонса на закрытых `/praktika` (`apps/web/tests/seo-structured-data.test.ts`, `apps/web/tests/public-release.test.ts`, `apps/web/tests/site-discovery.test.ts`, `apps/web/tests/paywall.test.tsx`) — _Depends on:_ F1, F2, F3, F4

### Other
- [x] `T1` Обновить статус шага 7.2b (shipped locally) и 7.3 (Change 252) в `docs/SPEC.md` §9 — _Depends on:_ F5

---

## Files

### Create / modify
~~~
apps/web/src/shared/lib/seo/page-head.ts
apps/web/src/routes/index.tsx
apps/web/src/routes/ege.index.tsx
apps/web/src/routes/ege_.$slug.$subtopic.tsx
apps/web/src/routes/ege_.$slug.praktika.tsx
apps/web/src/routes/courses.index.tsx
apps/web/src/routes/courses.$courseSlug.tsx
apps/web/src/routes/courses_.$courseSlug.$lessonSlug.tsx
apps/web/src/routes/practice.index.tsx
apps/web/src/routes/practice.$taskId.tsx
apps/web/src/routes/pricing.tsx
apps/web/src/routes/llms[.]txt.ts
apps/web/src/pages/site-discovery/api/llms.server.ts
apps/web/src/pages/site-discovery/index.ts
apps/web/src/pages/topic-lesson/components/practice-preview.tsx
apps/web/src/pages/topic-lesson/components/practice-body.tsx
apps/web/src/pages/topic-lesson/topic-practice-page.tsx
apps/web/src/pages/topic-lesson/topic-lesson.module.css
apps/web/tests/seo-structured-data.test.ts
apps/web/tests/public-release.test.ts
apps/web/tests/site-discovery.test.ts
apps/web/tests/paywall.test.tsx
docs/SPEC.md
~~~

### Do NOT touch
- Backend API, схема БД, `content/practice-bank/bank.json`, уроки `*.lesson.tsx`.
- Новые посадочные `/practice/ege-$number`, блок «Похожие задачи» и Nginx `proxy_cache` — отдельный Change 253.
- Build-time OG-карточки и IndexNow — отдельный Change 254.

---

## Contracts

See `docs/SPEC.md` §5, §6.1, §9 (step 7.3), `docs/FRONTEND.md`, `DESIGN.md` and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Дополнительно к `python3 scripts/gate.py affected`:
- `pnpm --filter web exec vitest run tests/seo-structured-data.test.ts tests/public-release.test.ts tests/site-discovery.test.ts tests/paywall.test.tsx`;
- Playwriter на 1440px и 390px: проверка HTML `<title>`, `<meta name="description">`, `<script type="application/ld+json">` на `/`, `/ege`, `/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski`, `/ege/25-deliteli-i-maski/praktika` (мета-анонс на закрытой практике + визуальная проверка), `/courses/python`, `/practice`, `/practice/task-10-pub-01`, `/pricing` и ответ `/llms.txt`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `9cbdf44b` (working tree) | Critical Gate (`format`, `web-lint`, `web-typecheck`, `docs-links`) + `paid-leak` | PASS | 83s |
| `9cbdf44b` (working tree) | Focused Vitest (`seo-structured-data`, `public-release`, `site-discovery`, `paywall`: 28/28) | PASS | 2.3s |
| `9cbdf44b` (working tree) | Playwriter 1440px/390px (`/`, `/ege`, `/ege/10-poisk-v-tekstovom-processore/*`, `/ege/25-deliteli-i-maski/praktika`, `/courses`, `/courses/python`, `/practice`, `/practice/task-10-pub-01`) + live `/llms.txt` | PASS | 18s |

---

## Implementation Notes

- В локальном dev-стеке `PAYWALL_ENABLED=false`, поэтому живая страница `/ege/25-deliteli-i-maski/praktika` открывается без гейта и честно отдаёт `isAccessibleForFree: true` без `hasPart` (соблюдение правила отсутствия клоакинга Change 192 / 249). Отрисовка `PracticePreview` и `hasPart` `.paywall` при закрытом доступе покрыты `tests/paywall.test.tsx` и `tests/seo-structured-data.test.ts`, а отсутствие утечки платного контента подтверждено гейтом `paid-leak`.
- `pageHead.truncateDescription` очищает inline-маркеры Markdown (`**...**`, `` `...` ``), чтобы `<meta name="description">` и JSON-LD на страницах задач практики всегда содержали чистый текст.

---

## Commit Message

```
feat(change-252): semantic SEO titles, JSON-LD, locked praktika preview, /llms.txt
```
