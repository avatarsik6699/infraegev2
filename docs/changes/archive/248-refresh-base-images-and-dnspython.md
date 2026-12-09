# CHANGE 248 — Refresh pinned production base images and upgrade `dnspython` for Trivy image gate

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `248` |
| Slug | `refresh-base-images-and-dnspython` |
| Title | Refresh pinned production base images and upgrade `dnspython` for Trivy image gate |
| Status | `archived` |
| Branch | `feature/248-refresh-base-images-and-dnspython` |

---

## Goal

Clear the Trivy `HIGH`/`CRITICAL` findings reported by `Publish production images` (`images.yml`) by refreshing the pinned `nginx`, `node`, and `python` base image digests (`nginx:1.30.8-alpine`, `node:22.23.5-slim`, `python:3.12-slim`) and upgrading `dnspython` (`2.9.0 → 2.9.2`, `CVE-2026-128089`).

---

## Backlog

### Images & Dependencies
- [x] `I1` Upgrade `dnspython` (`2.9.0 → 2.9.2`, `CVE-2026-128089`) in `apps/api/uv.lock` — _Depends on:_ —
- [x] `I2` Refresh pinned base image digests in `infra/nginx/Dockerfile`, `infra/docker-compose.yml`, `apps/web/Dockerfile`, and `apps/api/Dockerfile`, pruning superseded OS package upgrade pins and adding only what Trivy still requires (if any) — _Depends on:_ —

### Verification
- [x] `T1` Pass local `bash scripts/image-gate.sh` (build + Trivy `HIGH,CRITICAL --ignore-unfixed` on `web`, `api`, `nginx`), `bash scripts/security-gate.sh changed-dependencies` (`pip-audit`), `scripts/tests/web-image-build.test.sh`, `api-lint`/`api-typecheck`/`docs-links`, and `make clean` — _Depends on:_ I1, I2

---

## Files

### Create / modify
~~~
docs/changes/248-refresh-base-images-and-dnspython.md
apps/api/uv.lock
apps/api/Dockerfile
apps/web/Dockerfile
infra/nginx/Dockerfile
infra/docker-compose.yml
~~~

### Do NOT touch
- Application runtime logic (`apps/api/app/`, `apps/web/src/`)
- `apps/api/migrations/`, `infra/database-schema`, `docs/SPEC.md`

---

## Contracts

Production Docker images keep exact `@sha256:` pinned base images, non-root runtime users, and healthchecks; Trivy `HIGH,CRITICAL --ignore-unfixed` passes with 0 findings on all three images.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Local `scripts/image-gate.sh` + `security-gate.sh pre-push` + `changed-dependencies` before pushing to `origin/main`.

### Gate evidence

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| working tree (248) | `bash scripts/image-gate.sh` (Trivy 0.76.1 `HIGH,CRITICAL --ignore-unfixed` on `web`, `api`, `nginx`: 0 findings) | PASS | 65.0 |
| working tree (248) | `bash scripts/security-gate.sh dependencies` (`pnpm audit` + `pip-audit`: 0 findings) | PASS | 8.0 |
| working tree (248) | `web-image-build`, `auth-edge`, `paid-gate`, `practice-read-limit`, `auxiliary-pages` (5/5) + `api-lint`, `api-typecheck`, `docs-links`, `format` (4/4) + `make clean` | PASS | 49.0 |

---

## Implementation Notes

None

---

## Commit Message

```
fix(images): refresh pinned nginx, node, and python base digests and upgrade dnspython
```
