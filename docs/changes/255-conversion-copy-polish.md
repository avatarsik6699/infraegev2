# CHANGE 255 — Conversion and Site Copy Polish

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `255` |
| Slug | `conversion-copy-polish` |
| Title | Conversion and Site Copy Polish |
| Status | `active` |
| Branch | `feature/255-conversion-copy-polish` |

---

## Goal

Execute SPEC §9 step 7.6: apply conversion (`cro`) and editorial (`copy-editing`) improvements across
the public entry surfaces — homepage (`/`), pricing (`/pricing`), checkout (`/subscribe`), paywall
(`PaywallGate` and `paywallCopy`), and catalogs (`/ege`, `/courses`, `/practice`) — strictly within
`DESIGN.md` («The Clean Textbook») and existing E2E/unit contracts so incoming organic and external
traffic understands value immediately and faces less friction before registering or subscribing.

---

## Backlog

### Frontend
- [x] `F1` Sharpen homepage (`/`) hero lead, factual proof strip (all 25 EGE-2027 topics, Python + Excel courses, practice bank), path-tile value propositions, and «Попробуйте прямо сейчас» registration bridge — _Depends on:_ —
- [x] `F2` Upgrade `/pricing` and `/subscribe` conversion clarity: exact free-scope lead, concrete annual savings copy, richer comparison labels, a calm Clean-Textbook `PricingFaq` objection-handling section (no auto-renewal, refund link `/refund`, receipt, instant access), and refund/sign-in clarity on `/subscribe` — _Depends on:_ —
- [x] `F3` Improve `PaywallGate` and `paywallCopy`: show topic/course locked content summary on the guest paywall (without prices, keeping existing heading and test contracts) plus sign-in method clarity, and replace formulaic phrasing in `paywallCopy` — _Depends on:_ —
- [x] `F4` Sharpen catalog leads on `/ege` (ФИПИ ЕГЭ-2027 + goal-filter cue), `/courses` (concrete Python/Excel exam value), and `/practice` (task count + instant checking without registration) — _Depends on:_ —
- [x] `F5` Update and add focused unit tests covering the new `/pricing` FAQ, guest paywall unlock preview, and updated homepage/catalog conversion copy — _Depends on:_ F1, F2, F3, F4

---

## Files

### Create / modify
~~~
apps/web/src/pages/foundation/foundation-page.tsx
apps/web/src/pages/pricing/pricing-page.tsx
apps/web/src/pages/pricing/pricing-page.module.css
apps/web/src/pages/pricing/components/pricing-faq.tsx
apps/web/src/pages/checkout/checkout-page.tsx
apps/web/src/features/paywall/ui/paywall-gate.tsx
apps/web/src/features/paywall/ui/paywall-gate.module.css
apps/web/src/features/paywall/model/paywall-unlocks.ts
apps/web/src/pages/topic-catalog/topic-catalog-page.tsx
apps/web/src/pages/course-catalog/course-catalog-page.tsx
apps/web/src/pages/practice-catalog/practice-catalog-page.tsx
apps/web/tests/paywall.test.tsx
apps/web/tests/conversion-copy.test.tsx
~~~

### Do NOT touch
- `apps/api/**` (no backend or API schema changes)
- `content/practice-bank/**` (task statements stay untouched per SPEC §9)
- `apps/web/src/pages/legal/**` and `apps/web/src/pages/privacy/**` (legal documents stay untouched per SPEC §9)
- `apps/web/src/entities/lesson/content/**` (lesson prose editing is SPEC §9 step 7.7)

---

## Contracts

See `docs/SPEC.md` §5 and §9 (step 7.6), `docs/FRONTEND.md`, `DESIGN.md`, and the Files list above.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

None

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| working tree (2026-12-09) | `format`, `web-lint`, `web-typecheck`, `docs-links`; focused Vitest (5 files, 45 tests); Playwriter desktop/mobile check (`/`, `/ege`, `/courses`, `/practice`) | PASS | 98s |

---

## Implementation Notes

None

---

## Commit Message

```
feat(change-255): conversion and copy polish for home, pricing, paywall and catalogs
```
