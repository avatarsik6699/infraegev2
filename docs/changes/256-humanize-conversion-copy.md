# CHANGE 256 — Humanize Conversion Copy and Leads

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `256` |
| Slug | `humanize-conversion-copy` |
| Title | Humanize Conversion Copy and Leads |
| Status | `active` |
| Branch | `feature/256-humanize-conversion-copy` |

---

## Goal

Refine the public leads and conversion copy from Change 255 through `humanizer` and `copy-editing`
passes based on architect feedback: restore the warm rhythm of the homepage hero lead with the
«без регистрации и смс» touch, remove bureaucratic phrasing and loose dashes across `/`, `/pricing`,
`/subscribe`, `PaywallGate`, and `/ege` / `/courses` / `/practice`, then ship Changes 255–256 to
production.

---

## Backlog

### Frontend
- [x] `F1` Update homepage (`/`) hero lead to the architect's humanized version («…без регистрации и смс») and de-stiffen path-tile descriptions and «Попробуйте прямо сейчас» copy — _Depends on:_ —
- [x] `F2` Humanize `/pricing`, `PricingFaq`, `/subscribe`, `PaywallGate`, and `paywallCopy` (remove loose dashes, colon reveals, and bureaucratic phrasing while preserving all test/E2E contracts) — _Depends on:_ —
- [x] `F3` Humanize catalog leads on `/ege`, `/courses`, and `/practice` — _Depends on:_ —
- [x] `F4` Update focused tests in `paywall.test.tsx` and `conversion-copy.test.tsx` for the humanized copy — _Depends on:_ F1, F2, F3

---

## Files

### Create / modify
~~~
apps/web/src/pages/foundation/foundation-page.tsx
apps/web/src/pages/pricing/pricing-page.tsx
apps/web/src/pages/pricing/components/pricing-faq.tsx
apps/web/src/pages/checkout/checkout-page.tsx
apps/web/src/features/paywall/ui/paywall-gate.tsx
apps/web/src/features/paywall/model/paywall-unlocks.ts
apps/web/src/pages/topic-catalog/topic-catalog-page.tsx
apps/web/src/pages/course-catalog/course-catalog-page.tsx
apps/web/src/pages/practice-catalog/practice-catalog-page.tsx
apps/web/tests/paywall.test.tsx
apps/web/tests/conversion-copy.test.tsx
~~~

### Do NOT touch
- `apps/api/**`
- `content/practice-bank/**`
- `apps/web/src/pages/legal/**` and `apps/web/src/pages/privacy/**`
- `apps/web/src/entities/lesson/content/**`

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
| working tree (2026-12-10) | `format`, `web-lint`, `web-typecheck`, `docs-links`; focused Vitest (5 files, 45 tests); Playwriter desktop/mobile check (`/`) | PASS | 116s |

---

## Implementation Notes

None

---

## Commit Message

```
feat(change-256): humanize home, pricing, paywall and catalog leads
```
