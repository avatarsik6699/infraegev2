# CHANGE 254 — Персональные OG-карточки, кнопки «Поделиться» и IndexNow

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `254` |
| Slug | `og-cards-share-indexnow` |
| Title | Персональные OG-карточки, кнопки «Поделиться» и IndexNow |
| Status | `archived` |
| Branch | `feature/254-og-cards-share-indexnow` |

---

## Goal

Реализовать шаг 7.5 дорожной карты [SPEC §9](../../SPEC.md#9-roadmap):
1. Build-time генерация 27 персональных OG-карточек (1200×630 PNG) в `apps/web/public/og/` для всех
   25 тем ЕГЭ-2027 и 2 курсов (Python и Excel) в визуальной системе `DESIGN.md`, и подключение их в
   `og:image`, `twitter:image` и JSON-LD на страницах тем, курсов, хабов и задач практики.
2. Кнопка «Поделиться / Скопировать ссылку» (`ShareLink` через `shared/lib/clipboard`) на страницах
   задач (`/practice/$taskId`), уроков (`/ege/$slug/$subtopic`, `/ege/$slug/praktika`,
   `/courses/$courseSlug/$lessonSlug`) и хабов практики (`/practice/ege-$number`).
3. Верификационный ключ IndexNow (`apps/web/public/kodumka-indexnow-2026.txt`) и CLI-скрипт отправки
   URL `scripts/indexnow_submit.py` (с поддержкой `--dry-run`, чтения из sitemap и батчинга) для
   мгновенной индексации обновлений в Яндексе и Bing.

---

## Backlog

### Media
- [x] `M1` Написать детерминированный генератор OG-карточек `scripts/generate_og_cards.py` (Pillow, 1200×630 PNG, шрифт Ubuntu/DejaVu, фирменный знак и палитра `DESIGN.md`, режим `--check`) и сгенерировать 27 PNG в `apps/web/public/og/` (`ege-1.png` .. `ege-18.png`, `ege-19-21.png`, `ege-22.png` .. `ege-27.png`, `course-python.png`, `course-excel.png`) — _Depends on:_ —

### Frontend
- [x] `F1` Расширить `apps/web/src/shared/lib/seo/page-head.ts` опциональными `imagePath` и `imageAlt` (для `og:image`, `twitter:image` и JSON-LD `image`) и подключить персональные `/og/*.png` на маршрутах `/ege/$slug/$subtopic`, `/ege/$slug/praktika`, `/courses/$courseSlug`, `/courses/$courseSlug/$lessonSlug`, `/practice/ege-$number` и `/practice/$taskId` — _Depends on:_ M1
- [x] `F2` Расширить `apps/web/src/shared/lib/clipboard/browser-adapter.ts` функцией `shareLink` (Web Share API + fallback `navigator.clipboard.writeText`), создать общий компонент `apps/web/src/shared/components/share-link/` и добавить его на задачи (`/practice/$taskId`), уроки (`TopicSubtopicPage`, `TopicPracticePage`, `CourseLessonPage`) и хабы практики (`PracticeHubPage`) — _Depends on:_ —
- [x] `F3` Добавить модульные тесты OG-карточек (существование, 1200×630 PNG, подключение в `pageHead`), компонента `ShareLink` и обновлённых метаданных (`apps/web/tests/og-cards-and-share.test.tsx`) — _Depends on:_ F1, F2

### Infra / Scripts
- [x] `I1` Добавить файл верификации IndexNow `apps/web/public/kodumka-indexnow-2026.txt`, CLI-скрипт `scripts/indexnow_submit.py` (`--dry-run`, `--urls`, `--from-sitemap`, батчинг, валидация хоста) и модульный тест `scripts/tests/indexnow_submit_test.py` — _Depends on:_ —

### Other
- [x] `T1` Обновить статус шага 7.4 (shipped locally) и 7.5 (Change 254) в `docs/SPEC.md` §9 — _Depends on:_ F3, I1

---

## Files

### Create / modify
~~~
scripts/generate_og_cards.py
scripts/indexnow_submit.py
scripts/tests/indexnow_submit_test.py
apps/web/public/kodumka-indexnow-2026.txt
apps/web/public/og/*.png
apps/web/src/shared/lib/seo/page-head.ts
apps/web/src/shared/lib/clipboard/browser-adapter.ts
apps/web/src/shared/lib/clipboard/index.ts
apps/web/src/shared/components/share-link/share-link.tsx
apps/web/src/shared/components/share-link/share-link.module.css
apps/web/src/shared/components/share-link/index.ts
apps/web/src/routes/ege_.$slug.$subtopic.tsx
apps/web/src/routes/ege_.$slug.praktika.tsx
apps/web/src/routes/courses.$courseSlug.tsx
apps/web/src/routes/courses_.$courseSlug.$lessonSlug.tsx
apps/web/src/routes/practice.ege-{$number}.tsx
apps/web/src/routes/practice.$taskId.tsx
apps/web/src/pages/practice-task/practice-task-page.tsx
apps/web/src/pages/practice-catalog/practice-hub-page.tsx
apps/web/src/pages/topic-lesson/topic-subtopic-page.tsx
apps/web/src/pages/topic-lesson/topic-practice-page.tsx
apps/web/src/pages/topic-lesson/topic-lesson.module.css
apps/web/src/pages/course-lesson/course-lesson-page.tsx
apps/web/src/pages/course-lesson/course-lesson.module.css
apps/web/tests/og-cards-and-share.test.tsx
docs/SPEC.md
~~~

### Do NOT touch
- Backend API (`apps/api`), схема БД, `content/practice-bank/bank.json`, Nginx конфиги.
- Шаги 7.6–7.7 (CRO/копирайтинг и волны редактуры уроков) — отдельные changes.

---

## Contracts

See `docs/SPEC.md` §5, §9 (step 7.5), `docs/FRONTEND.md`, `DESIGN.md` and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Дополнительно к `python3 scripts/gate.py affected`:
- `python3 -I scripts/generate_og_cards.py --check`;
- `python3 -m unittest scripts.tests.indexnow_submit_test`;
- `pnpm --filter web exec vitest run tests/og-cards-and-share.test.tsx tests/seo-structured-data.test.ts tests/practice-hubs.test.tsx tests/public-release.test.ts`;
- Playwriter на 1440px и 390px: проверка `og:image` на `/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski`, `/courses/python`, `/practice/ege-10`, `/practice/task-10-pub-01`, кнопки «Поделиться» и ответа `/kodumka-indexnow-2026.txt` + `/og/ege-10.png` (`200 OK`).

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `88fb5379` (working tree) | Critical Gate (`format`, `python-format`, `web-lint`, `web-typecheck`, `host-ruff`, `host-python`, `docs-links`) | PASS | 76s |
| `88fb5379` (working tree) | `generate_og_cards.py --check` (27 cards 1200×630) + `indexnow_submit_test` (4/4) + focused Vitest (`og-cards-and-share`, `seo-structured-data`, `practice-hubs`, `public-release`: 22/22) | PASS | 2s |
| `88fb5379` (working tree) | Playwriter 1440px/390px (`/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski`, `/courses/python`, `/practice/ege-10`, `/practice/task-10-pub-01`) + live `/kodumka-indexnow-2026.txt` & `/og/*.png` | PASS | 10s |

---

## Implementation Notes

- Ключ IndexNow (`kodumka-indexnow-2026`) выбран в допустимом по протоколу формате `[a-z0-9-]` (21 символ), чтобы публично размещаемый верификационный файл `apps/web/public/kodumka-indexnow-2026.txt` не вызывал ложных срабатываний сканеров секретов.
- Функция `shareLink` размещена в существующем ESLint-разрешённом адаптере `apps/web/src/shared/lib/clipboard/browser-adapter.ts` без расширения платформенных границ.

---

## Commit Message

```
feat(change-254): personalized OG cards, ShareLink buttons, IndexNow CLI
```
