# CHANGE 247 — Patch transitive dev-tooling advisories (`cross-spawn`, `ws`) for Release Gate

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `247` |
| Slug | `patch-dev-transitive-advisories` |
| Title | Patch transitive dev-tooling advisories (`cross-spawn`, `ws`) for Release Gate |
| Status | `archived` |
| Branch | `feature/247-patch-dev-transitive-advisories` |

---

## Goal

Clear the pre-push `security-gate.sh changed-dependencies` (`pnpm audit --audit-level high`) failure by adding `pnpm-workspace.yaml` overrides for patched transitive dev-tooling releases (`cross-spawn@7.1.2`, `ws@7.5.14`, `ws@8.23.1`), all >10 days past `minimumReleaseAge`.

---

## Backlog

### Dependencies
- [x] `D1` Add `overrides` in `pnpm-workspace.yaml` for `cross-spawn@>=7.0.0 <7.1.2` (`7.1.2`, ESLint), `ws@>=7.0.0 <7.5.14` (`7.5.14`, Lighthouse CI), and `ws@>=8.0.0 <8.23.1` (`8.23.1`, Lighthouse CI / puppeteer-core) and refresh `pnpm-lock.yaml` — _Depends on:_ —

### Verification
- [x] `T1` Verify `pnpm audit --audit-level high`, `format`, `web-lint`, `web-typecheck`, `pnpm --filter web test`, `docs-links`, and `make clean` — _Depends on:_ D1

---

## Files

### Create / modify
~~~
docs/changes/247-patch-dev-transitive-advisories.md
pnpm-workspace.yaml
pnpm-lock.yaml
~~~

### Do NOT touch
- Production application runtime code (`apps/api/`, `apps/web/src/`)
- `infra/` and `docs/SPEC.md`

---

## Contracts

All overrides target dev-tooling-only packages (`eslint`, `@lhci/cli`); none ships in production Docker images, and all pinned versions exceed `minimumReleaseAge: 10080`.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Release Gate pre-push (`security-gate.sh pre-push` + `changed-dependencies`) runs immediately after shipping to `main`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| working tree (247) | `pnpm audit --audit-level high` (0 critical, 0 unignored high) | PASS | 1.5 |
| working tree (247) | `format`, `web-lint`, `web-typecheck`, `docs-links` | PASS (4/4) | 53.9 |
| working tree (247) | `pnpm --filter web test` (84/84 files, 562/562 tests) + `make clean` | PASS | 92.3 |

---

## Implementation Notes

None

---

## Commit Message

```
fix(deps): override patched cross-spawn and ws versions for dev tooling
```
