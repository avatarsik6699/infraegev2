# CHANGE 250 — Выравнивание каталога и банка задач с утверждённой спецификацией ФИПИ ЕГЭ-2027

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `250` |
| Slug | `fipi-2027-renumber-alignment` |
| Title | Выравнивание каталога и банка задач с утверждённой спецификацией ФИПИ ЕГЭ-2027 |
| Status | `archived` |
| Branch | `feature/250-fipi-2027-renumber-alignment` |

---

## Goal

Привести нумерацию тем ЕГЭ, банк задач, обобщённый план экзамена, ссылки, редиректы и иллюстрации в
соответствие с утверждённой спецификацией и демоверсией ФИПИ ЕГЭ-2027 от 12.11.2026
(`inf_11_2027.zip`, см. [SPEC §3](../../SPEC.md#3-data-model) и [SPEC §9 шаг 7.2a](../../SPEC.md#9-roadmap)).
В финальной версии ФИПИ-2027 задания 10, 13 и 23 вернулись к классическим темам (10 — поиск в
текстовом процессоре, 13 — маска подсети, 23 — анализ хода исполнения алгоритма), тема «Анализ
графов» исключена из КИМ, а задания 12 (машина Тьюринга) и 27 (1 файл, 1 строка из 2 чисел) уже
соответствуют утверждённому формату. Выравнивание выполняется до Change 251 (авторская тема №10) и
Change 252 (семантические заголовки и JSON-LD), чтобы ученики и поисковики не видели неверные
номера заданий.

---

## Backlog

### Data
- [x] `D1` Обновить `content/practice-bank/bank.json`: перенести `exam_numbers` с `[10]` на `[13]` у всех 235 задач `networks`, с `[13]` на `[23]` у всех 337 задач `branching-and-enumeration`; у всех 109 задач `graph-analysis` выставить `archived: true`, `catalog_visible: false` и убрать активные `lessons` / `theory_links` на удалённую тему (чтобы проходил `pnpm validate:content` и архивные задачи не попадали в каталог, sitemap и уроки) — _Depends on:_ —
- [x] `D2` Обновить `apps/web/src/shared/config/exam-topics.mjs`, `lesson-publication.mjs`, `lesson-publication.d.mts`: перенести `networks` на `[13]` (`routeSlug: "13-ip-adresa-i-maski"`), `branching-and-enumeration` на `[23]` (`routeSlug: "23-analiz-hoda-ispolneniya-algoritma"`), удалить `graph-analysis` из каталога и реестра публикаций, добавить на позицию `[10]` `id: "text-search"` («Поиск в текстовом процессоре», статус `planned` / «Скоро» без записи публикации); перегенерировать `apps/api/practice-registry.json`, `apps/api/practice-catalog-topics.json`, `apps/web/src/entities/lesson/content/topic-outlines.gen.ts` и `apps/web/src/shared/config/topic-subtopic-facts.gen.ts` через `node scripts/practice-registry.mjs` — _Depends on:_ D1

### Backend
- [x] `B1` Привести бэкенд-тесты банка задач в соответствие с новой нумерацией: переименовать и обновить `test_task_10_bank.py` → `test_task_13_bank.py` (`networks`, `exam_numbers == [13]`) и `test_task_13_bank.py` → `test_task_23_bank.py` (`branching-and-enumeration`, `exam_numbers == [23]`), удалить тест снятой темы `graph-analysis`, проверить `test_topic_bank_files.py` и `content/lesson-files/` на отсутствие висячих ссылок — _Depends on:_ D1, D2

### Frontend
- [x] `F1` Обновить `apps/web/src/entities/topic-catalog/exam-plan.ts`: синхронизировать примерное время выполнения заданий с утверждённым обобщённым планом ФИПИ ЕГЭ-2027 (12.11.2026): №13 → `3`, №17 → `14`, №19 → `6`, №20 → `8`, №21 → `11`, №23 → `8`, №27 → `40` (сумма остаётся 235 мин; уровни Б/П/В — 11/11/5 — без изменений) — _Depends on:_ D2
- [x] `F2` Настроить 301-редиректы переехавших slug на всех трёх маршрутах тем (`/ege/$slug`, `/ege_/$slug/$subtopic`, `/ege_/$slug/praktika`): добавить `"10-ip-adresa-i-maski": "13-ip-adresa-i-maski"` и `"13-analiz-hoda-ispolneniya-algoritma": "23-analiz-hoda-ispolneniya-algoritma"` в `legacyTopicRouteSlugs` (`apps/web/src/shared/config/legacy-routes.ts`) и подключить единую проверку `legacyTopicRouteSlugs` в `beforeLoad` всех трёх маршрутов с сохранением `$subtopic` и `#hash` — _Depends on:_ D2
- [x] `F3` Обновить тексты, внутренние ссылки и `routeSlug` в модулях уроков `networks.*` (10 → 13), `branching-and-enumeration.*` (13 → 23), в мини-курсе `python-practice.lesson.tsx` (убрать ссылку на `23-analiz-grafov`, перевести `10-ip-adresa-i-maski` → `13-ip-adresa-i-maski` и обновить номера), а также на главной странице `foundation-page.tsx` (динамический/точный текст про 24 доступные темы ЕГЭ из 25 и 2 мини-курса, пока тема №10 в статусе «Скоро»); удалить файлы снятого урока `graph-analysis.*` и запись `FINALS["graph-analysis"]` в `scripts/lesson_design/final_figures.py` — _Depends on:_ D2
- [x] `F4` Перестроить SVG-иллюстрации каталога и шапок тем в `scripts/mascot/topics.mjs` и `scripts/mascot/topic_heads.mjs`: перенести рисунок IP/маски с 10 на 13, траектории с 13 на 23, нарисовать рисунок в том же стиле Clean Textbook для №10 (текстовый документ и поиск слова), перегенерировать `apps/web/public/images/topics/{topic,head}-{10,13,23}*.svg` — _Depends on:_ D2
- [x] `F5` Обновить веб-тесты (`exam-topics.test.ts`, `public-release.test.ts`, `topic-catalog.test.tsx`, `networks-lesson.test.tsx`, `branching-and-enumeration-lesson.test.tsx`, `site-discovery.test.ts`), удалить `graph-analysis-lesson.test.tsx` (и проверить `path-builder.test.tsx` — удалить или перепривязать к живому медиа, если компонент используется только там), обновить E2E POM/фикстуры (`topic-catalog.page.ts`, `topic-lesson.page.ts`, `fixtures.ts`) и добавить проверки 301-редиректов старых slug подтем/практики и отображения №10 в статусе «Скоро» — _Depends on:_ F1, F2, F3, F4

### Infra
- [x] `I1` Добавить в `infra/nginx/conf.d/infraege.prod.conf` и `infra/nginx/conf.d/infraege.conf` ответ `410 Gone` для снятого маршрута `^/ege/23-analiz-grafov(?:/|$)` (чтобы поисковые системы гарантированно удалили упразднённую тему из индекса за один обход вместо soft-404) и покрыть это проверкой в `scripts/tests/practice-read-limit.test.sh` — _Depends on:_ F2

---

## Files

### Create / modify
~~~
content/practice-bank/bank.json
apps/api/practice-registry.json
apps/api/practice-catalog-topics.json
apps/api/tests/test_task_13_bank.py (renamed from test_task_10_bank.py)
apps/api/tests/test_task_23_bank.py (renamed from test_task_13_bank.py; old graph-analysis test removed)
apps/api/tests/test_topic_bank_files.py (verify / adjust if needed)
apps/web/src/shared/config/exam-topics.mjs
apps/web/src/shared/config/lesson-publication.mjs
apps/web/src/shared/config/lesson-publication.d.mts
apps/web/src/shared/config/legacy-routes.ts
apps/web/src/shared/config/topic-subtopic-facts.gen.ts
apps/web/src/entities/topic-catalog/exam-plan.ts
apps/web/src/entities/lesson/content/topic-outlines.gen.ts
apps/web/src/entities/lesson/content/networks.lesson.tsx
apps/web/src/entities/lesson/content/branching-and-enumeration.lesson.tsx
apps/web/src/entities/lesson/content/branching-and-enumeration.paid.*.tsx
apps/web/src/entities/lesson/content/graph-analysis.* (delete; preserved in git history)
apps/web/src/entities/course/content/python-practice.lesson.tsx
apps/web/src/pages/foundation/foundation-page.tsx
apps/web/src/routes/ege.$slug.tsx
apps/web/src/routes/ege_.$slug.$subtopic.tsx
apps/web/src/routes/ege_.$slug.praktika.tsx
apps/web/public/images/topics/topic-{10,13,23}.svg
apps/web/public/images/topics/head-{10,13,23}.svg
apps/web/public/images/topics/head-{10,13,23}-narrow.svg
scripts/mascot/topics.mjs
scripts/mascot/topic_heads.mjs
scripts/lesson_design/final_figures.py
infra/nginx/conf.d/infraege.prod.conf
infra/nginx/conf.d/infraege.conf
scripts/tests/practice-read-limit.test.sh
apps/web/tests/exam-topics.test.ts
apps/web/tests/public-release.test.ts
apps/web/tests/topic-catalog.test.tsx
apps/web/tests/networks-lesson.test.tsx
apps/web/tests/branching-and-enumeration-lesson.test.tsx
apps/web/tests/graph-analysis-lesson.test.tsx (delete)
apps/web/tests/path-builder.test.tsx (verify / update)
apps/web/tests/site-discovery.test.ts
apps/web/e2e/pages/topic-catalog.page.ts
apps/web/e2e/pages/topic-lesson.page.ts
apps/web/e2e/fixtures.ts
~~~

### Do NOT touch
- Написание содержания и задач новой темы №10 («Информационный поиск средствами текстового процессора») — отдельный Change 251 по `docs/runbooks/lesson-pipeline.md`.
- Семантическая пересборка `<title>` / `<meta description>` / JSON-LD и `/llms.txt` — отдельный Change 252.
- Задание 12 (машина Тьюринга) и задание 27 (анализ данных, 1 файл, 2 числа) — уже соответствуют утверждённой демоверсии ФИПИ ЕГЭ-2027.
- Авторизация, биллинг, база данных (схема/миграции не меняются; существующий прогресс учеников привязан к стабильным `material_id` `networks` и `branching-and-enumeration` и `task.id`, поэтому не ломается).

---

## Contracts

See `docs/SPEC.md` §1.3, §3, §5, §9 (step 7.2a) and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Дополнительно к `python3 scripts/gate.py affected`:
- `pnpm validate:content` (проверка целостности `bank.json`, реестров и привязок уроков);
- `python3 -I scripts/lesson_design/site_media.py --check` (`lesson-media`);
- `bash scripts/tests/practice-read-limit.test.sh` (Nginx 410 для `/ege/23-analiz-grafov*` и 301 trailing-slash);
- Playwriter на 1440px и 390px: проверка `/`, `/ege` (карточки №10 «Скоро», №13 «Маска подсети», №23 «Анализ хода исполнения алгоритма», иллюстрации и время), 301-редиректов старых подтем и `410` на `/ege/23-analiz-grafov`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `aef14ef2` (working tree) | `gate.py run`: `format`, `python-format`, `tooling-lint`, `web-lint`, `web-typecheck`, `shell-lint`, `api-lint`, `api-typecheck`, `host-ruff`, `host-python`, `docs-links`, `content-static`, `lesson-media`, `infra-config`, `paid-leak` (15/15) | PASS | 137s |
| `aef14ef2` (working tree) | Vitest full web suite (84 files, 561 tests); pytest (`test_task_13_bank.py`, `test_task_23_bank.py`, `test_topic_bank_files.py`, 7/7); `site_media_test` (5/5); `practice-read-limit.test.sh` (dev+prod Nginx 410/301); LSP diagnostics (`typescript-lsp`, `python-lsp`); Playwriter 1440px/390px + live HTTP 301/410, `/api/tasks/facets` & `/sitemap-static.xml` | PASS | 121s |

---

## Implementation Notes

- Тема `networks` сохранила статус бесплатной после переноса с №10 на №13 (`FREE_TASKS` в `scripts/validate-content-links.mjs` и [SPEC §2.2](../../SPEC.md#22-key-entities) обновлены: `1–11, 13, 14 и 16`), чтобы не закрывать ранее открытый материал и не резать модуль на платные чанки.
- Стабильные `material_id` (`networks`, `branching-and-enumeration`) и `task.id` (`task-10-*`, `task-13-*`) сохранены неизменными, поэтому сохранённый прогресс учеников в БД не теряется.
- Компонент `PathBuilder` сохранён в `shared/components/learning-content`, его тест `path-builder.test.tsx` переведён на встроенную фикстуру графа без зависимости от удалённого `graph-analysis.media.ts`.

---

## Commit Message

```
feat(change-250): align EGE catalog and bank with approved FIPI 2027 KIM
```
