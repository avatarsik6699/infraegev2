# CHANGE 251 — Тема №10 «Поиск в текстовом процессоре»

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `251` |
| Slug | `topic-10-text-search` |
| Title | Тема №10 «Поиск в текстовом процессоре» |
| Status | `archived` |
| Branch | `feature/251-topic-10-text-search` |

---

## Goal

Опубликовать на сайте полноценную бесплатную тему ЕГЭ №10 «Поиск в текстовом процессоре»
(`/ege/10-poisk-v-tekstovom-processore`, `id: "text-search"`) по утверждённой спецификации и
демоверсии ФИПИ ЕГЭ-2027 (12.11.2026) и обязательному пайплайну
[lesson-pipeline.md](../../runbooks/lesson-pipeline.md) / [lesson-patterns.md](../../runbooks/lesson-patterns.md)
(см. [SPEC §1.3, §2.2, §9 шаг 7.2b](../../SPEC.md#9-roadmap)). Исходный материал
[10_text_search.md](../../artifacts/lessons/10_text_search.md) подтверждён архитектором. После Change 251
все 25 тем ЕГЭ (задания 1–27) на сайте опубликованы и соответствуют финальному КИМ-2027.

---

## Карта темы (Этап 3 `lesson-pipeline.md`)

| № | Подтема (`slug`) | Уровень | Что закрывает | Сквозной пример |
|---:|---|---|---|---|
| 1 | Область поиска, главы и сноски (`oblast-i-snoski`) | основной | Выделение главы, исключение заголовков/оглавления/сносок в Word и LibreOffice Writer | Повесть «Старый дом» (главы I–II + сноска) |
| 2 | Целое слово, регистр и буква «ё» (`slovo-i-registr`) | основной | Подстрока vs «Только слово целиком», регистр `дом`/`Дом`/`ДОМ`, `е` ≠ `ё` | Глава II повести «Старый дом» |
| 3 | Дефисные слова и сочетания внутри слов (`defis-i-podstroki`) | основной | Дефис как разделитель в Word/Writer, `-слово`/`слово-`, границы формулы «все − отдельные», «раз» vs «слов» | `дом-музей`, `кто-то`, `пополам` в главе II |
| 4 | Проверка и сложные условия на Python (`proverka-na-python`) | основной | Ловушка `\b` на дефисе, `re.findall` с сохранением дефиса, печать спорных слов | Разбор текста главы II на Python |
| 5 | Прямое чтение `.docx`/`.odt` и регулярные выражения (`shablony-i-formaty`) | дополнительный | Чтение основного текста `.docx` (`word/document.xml`) и `.odt` (`content.xml` без `<text:note>`), регулярные выражения Writer | Те же файлы `.docx`/`.odt` и шаблоны словоформ |
| — | Практика и итог (`praktika`) | итог | Сквозная задача, карта темы, цикл решения, частые ошибки, итог, самопроверка и 6 смешанных задач в формате ЕГЭ | Повесть «Старый дом» + оригинальные тексты `.odt`/`.docx`/`.txt` |

---

## Backlog

### Data
- [x] `D1` Создать оригинальные авторские учебные и экзаменационные текстовые файлы (`.txt`, `.docx`, `.odt`, со сносками, двумя–тремя главами, заголовками, дефисными словами, разным регистром и `е`/`ё`) в `content/lesson-files/topic-10/` и добавить их content-addressed копии в `content/practice-bank/files/` + `bank.files` — _Depends on:_ —
- [x] `D2` Добавить в `content/practice-bank/bank.json` 36 оригинальных задач (`task-10-ts1-01` .. `task-10-ts6-06`: по 6 задач на 4 основные подтемы, 6 на дополнительную подтему с `counts_toward_mastery: false`, 6 смешанных задач в формате ЕГЭ на «Практику и итог» без `theory_links`; все с `exam_numbers: [10]`, подсказками, разборами и Python-решениями ≤ 64 символов в строке, плюс 8 экзаменационных задач сделать `catalog_visible: true` для `/practice` и `sitemap-practice`) — _Depends on:_ D1
- [x] `D3` Добавить `textSearchLessonPublication` (`id: "text-search"`, `routeSlug: "10-poisk-v-tekstovom-processore"`, `taskNumbers: [10]`, `status: "published"`) в `apps/web/src/shared/config/lesson-publication.mjs` и `.d.mts`, обновить `bank.materials`/`bank.courses` и перегенерировать реестры через `node scripts/practice-registry.mjs` — _Depends on:_ F2

### Media
- [x] `M1` Добавить построители SVG-схем темы №10 в `scripts/lesson_design/figures.py` (зоны документа с главой и сноской `doc_zones`, границы слова и дефис `word_bounds`, подсчёт «вхождений» vs «слов» `occ_vs_words`) и запись `FINALS["text-search"]` в `scripts/lesson_design/final_figures.py`; сгенерировать `apps/web/src/entities/lesson/content/text-search.media.ts` через `python3 -I scripts/lesson_design/site_media.py` — _Depends on:_ —

### Frontend
- [x] `F1` Написать модуль урока `apps/web/src/entities/lesson/content/text-search.lesson.tsx` по [10_text_search.md](../../artifacts/lessons/10_text_search.md), шаблону 4.2 и паттернам П1–П18 (5 подтем + `praktika`, `accessTier: "free"`, самопроверки `checkpoint` в каждой подтеме и на итоге, `LessonDiagram`, `LessonStepper`, `LessonTable`, `CodeBlock`, `CodeRunner`, `VariantPicker`, `TopicCheatSheet`, `FinalMistake`, `LessonSummary`, `PythonTerm`) — _Depends on:_ M1
- [x] `F2` Проверить и обновить ссылки/счётчики (`python-practice.lesson.tsx` при необходимости, `exam-topics.test.ts`, `public-release.test.ts`, `topic-catalog.test.tsx`, `site-discovery.test.ts`) и добавить полноценный тест урока `apps/web/tests/text-search-lesson.test.tsx` (проверяет структуру подтем, все программы с выводом, компиляцию фрагментов, валидность медиа и маршрутов) — _Depends on:_ D3, F1

### Backend
- [x] `B1` Написать независимый тест банка `apps/api/tests/test_task_10_bank.py` (пересчёт всех 36 ответов другим способом — ручной сканер символов и прямой XML-разбор `.docx`/`.odt` без повторного использования кода решений банка; запуск каждой программы-решения рядом с файлами `topic-10`; проверка `checker`, `counts_toward_mastery`, `theory_links`, длины строк ≤ 64) и обновить `apps/api/tests/test_topic_bank_files.py` (`prefixes` включает `"10"`) — _Depends on:_ D2, D3

### Other
- [x] `T1` Заполнить запись качества `docs/artifacts/lessons/10-poisk-v-tekstovom-processore.quality.md` и обновить `docs/SPEC.md` §9 шаг 7.2b (Change 251) — _Depends on:_ B1, F2

---

## Files

### Create / modify
~~~
docs/artifacts/lessons/10_text_search.md
docs/artifacts/lessons/10-poisk-v-tekstovom-processore.quality.md
docs/SPEC.md
content/lesson-files/topic-10/*
content/practice-bank/files/*
content/practice-bank/bank.json
apps/api/practice-registry.json
apps/api/practice-catalog-topics.json
apps/api/tests/test_task_10_bank.py
apps/api/tests/test_topic_bank_files.py
scripts/lesson_design/figures.py
scripts/lesson_design/final_figures.py
apps/web/src/shared/config/lesson-publication.mjs
apps/web/src/shared/config/lesson-publication.d.mts
apps/web/src/shared/config/topic-subtopic-facts.gen.ts
apps/web/src/entities/lesson/content/topic-outlines.gen.ts
apps/web/src/entities/lesson/content/text-search.media.ts
apps/web/src/entities/lesson/content/text-search.lesson.tsx
apps/web/tests/text-search-lesson.test.tsx
apps/web/tests/exam-topics.test.ts
apps/web/tests/public-release.test.ts
apps/web/tests/topic-catalog.test.tsx
apps/web/tests/site-discovery.test.ts
~~~

### Do NOT touch
- Семантическая пересборка `<title>` / `<meta description>` / JSON-LD и `/llms.txt` — отдельный Change 252.
- Другие 24 опубликованные темы ЕГЭ, мини-курсы, авторизация, биллинг, схема БД.
- Архивный исходник `docs/artifacts/lessons/10.md` (бывшая тема IP-адресов).

---

## Contracts

See `docs/SPEC.md` §1.4, §2.2, §2.3, §3, §5, `docs/runbooks/lesson-pipeline.md`, `docs/runbooks/lesson-patterns.md` and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Дополнительно к `python3 scripts/gate.py affected`:
- `pnpm validate:content`;
- `python3 -I scripts/lesson_design/site_media.py --check`;
- `cd apps/api && uv run --frozen pytest tests/test_task_10_bank.py tests/test_topic_bank_files.py`;
- `pnpm --filter web exec vitest run tests/text-search-lesson.test.tsx tests/exam-topics.test.ts tests/public-release.test.ts tests/topic-catalog.test.tsx tests/site-discovery.test.ts`;
- Playwriter на 1440px и 390px: проверка `/`, `/ege` (25 из 25 открыты, нет «Скоро»), всех 5 подтем и `praktika` темы `/ege/10-poisk-v-tekstovom-processore/*`, скачивания `.odt`/`.docx`/`.txt` вложений и интерактивных схем/запускаемого кода.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `807e746b` (working tree) | Critical Gate (`format`, `python-format`, `web-lint`, `web-typecheck`, `api-lint`, `api-typecheck`, `host-ruff`, `host-python`, `docs-links`, `content-static`, `lesson-media`, `paid-leak`) + `site_media_test` | PASS | 139s |
| `807e746b` (working tree) | Focused pytest (`test_task_10_bank.py`, `test_topic_bank_files.py`: 4/4) + focused Vitest (`text-search-lesson`, `exam-topics`, `public-release`, `topic-catalog`, `site-discovery`, `paywall`: 45/45) + `pnpm validate:content` (25 topics, 8235 tasks) | PASS | 16s |
| `807e746b` (working tree) | Live dev stack (`practice-local.py import`, rebuilt `api`, reloaded `nginx`) + Playwriter 1440px/390px (`/`, `/ege`, 5 subtopics + `praktika`, `/practice?topics=ege-10`, `/sitemap-static.xml`, `/sitemap-practice/1.xml`, `.docx`/`.odt`/`.txt` downloads) | PASS | 45s |

---

## Implementation Notes

- В банке `content/practice-bank/bank.json` действует инвариант разделения: задачи уроков имеют `catalog_visible: false`, а задачи каталога `/practice` — `catalog_visible: true` и `lessons: []`. Поэтому к 36 задачам урока (`task-10-ts1-01` .. `task-10-ts6-06`) добавлены 8 самостоятельных публичных задач (`task-10-pub-01` .. `task-10-pub-08`) с подсказками, разборами и ссылками на теорию темы `text-search` (итого 44 оригинальные задачи, все покрыты независимым тестом `test_task_10_bank.py`).
- Префиксы `task-10-ts*` / `task-10-pub-*` не пересекаются с существующими `task-10-1-* .. task-10-8-*` темы `networks` (перенумерованной в №13 в Change 250) и одновременно сохраняют соглашение `topic-{id.split('-')[1]}` в `test_topic_bank_files.py`.

---

## Commit Message

```
feat(change-251): publish EGE topic 10 text search lesson and bank
```
