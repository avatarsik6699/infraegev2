# CHANGE 241 — Edge security headers, asset caching, keepalive, and compact deploy

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `241` |
| Slug | `edge-security-caching-deploy` |
| Title | Edge security headers, asset caching, keepalive, and compact deploy |
| Status | `archived` |
| Branch | `feature/241-edge-security-caching-deploy` |

---

## Goal

Fix silent Nginx `add_header` inheritance loss that currently strips HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` on `/api/*`, `/assets/paid/*`, `/_task-files/*`, `/fonts/*`, and `/health*` in production. Replace the dead `/_build/` rule with immutable caching for public `/assets/`, add `text/javascript` gzip + `worker_processes auto` + upstream HTTP/1.1 keepalive, align edge proxy headers and `429` status codes, shrink the production release archive from ~31.6 MB to <300 KB, remove the duplicate `.venv` Docker layer in `apps/api/Dockerfile`, and pin security-gate scanner images to immutable `@sha256` digests.

---

## Backlog

### Infra
- [x] `I1` Extract production security headers into `infra/nginx/snippets/security-headers.conf` and include it in every `infraege.prod.conf` and `snippets/billing.conf` location that defines `add_header`, preserving HSTS/CSP/nosniff/Referrer/Permissions-Policy across all responses — _Depends on:_ —
- [x] `I2` Update `infra/nginx/nginx.conf`, `infra/nginx/conf.d/infraege.prod.conf`, `infra/nginx/conf.d/infraege.conf`, and `infra/nginx/snippets/auxiliary-maps.conf`: replace dead `/_build/` with `location ^~ /assets/` (immutable 1-year edge cache in production while preserving gated `/assets/paid/`), add `text/javascript` to `gzip_types` and `gzip_proxied any`, enable `worker_processes auto`, and configure HTTP/1.1 `upstream` keepalive pools for `web:3000` and `api:8000` — _Depends on:_ I1
- [x] `I3` Standardize Nginx proxy contracts: add `limit_req_status 429` on `/api/tasks/*/check`, forward `X-Request-ID` on `/api/tasks*`, and forward `X-Real-IP` in `infra/nginx/snippets/billing.conf` — _Depends on:_ I1
- [x] `I4` Scope the `git archive` release bundle in `.github/workflows/deploy.yml` to host-required paths (`infra/`, `ops/`, runtime `scripts/`, excluding dev/override compose files and offline authoring/test scripts) — _Depends on:_ —
- [x] `I5` Optimize `apps/api/Dockerfile` to avoid `chown -R appuser:appuser /app` duplicating the `.venv` layer (create user before `uv sync` / `COPY --chown`) — _Depends on:_ —
- [x] `I6` Pin `zricethezav/gitleaks:v8.30.1` and `aquasec/trivy:0.76.1` to immutable `@sha256:` digests in `scripts/security-gate.sh` — _Depends on:_ —

### Other
- [x] `T1` Update and expand edge/deploy contract tests (`scripts/tests/paid-gate.test.sh`, `scripts/tests/practice-read-limit.test.sh`, `scripts/tests/auth-edge.test.sh`, `scripts/tests/deploy_orchestration_test.py`) to verify preserved security headers, `/assets/` immutable caching, `429` on `/check`, and scoped release archive contents — _Depends on:_ I1, I2, I3, I4

---

## Files

### Create / modify
~~~
docs/changes/241-edge-security-caching-deploy.md
infra/nginx/nginx.conf
infra/nginx/conf.d/infraege.conf
infra/nginx/conf.d/infraege.prod.conf
infra/nginx/snippets/auxiliary-maps.conf
infra/nginx/snippets/billing.conf
infra/nginx/snippets/security-headers.conf
.github/workflows/deploy.yml
apps/api/Dockerfile
scripts/security-gate.sh
scripts/tests/paid-gate.test.sh
scripts/tests/practice-read-limit.test.sh
scripts/tests/auth-edge.test.sh
scripts/tests/deploy_orchestration_test.py
~~~

### Do NOT touch
- `apps/api/app/` and `apps/api/migrations/` (covered by Change 242)
- `apps/web/src/` (covered by Changes 243–244)
- `docs/SPEC.md` (no product/spec-level contract changes)

---

## Contracts

See `docs/SPEC.md` §6–§8 and the Files list above. Do not hand-copy the schema, endpoints, types, or env vars into this file — the codebase and `SPEC.md` are the source of truth; this file only tracks what to build and what's left.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Run Nginx isolated edge contracts (`paid-gate.test.sh`, `practice-read-limit.test.sh`, `auth-edge.test.sh`, `auxiliary-pages.test.sh`), `deploy_orchestration_test.py`, `security_gate_test.py`, `apps/api/Dockerfile` build smoke check, and local dev stack (`make dev`) header/Playwriter verification.

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `83f6aad2` (working tree) | `format`, `python-format`, `shell-lint`, `api-lint`, `api-typecheck`, `host-ruff`, `host-python`, `docs-links`, `infra-config`, `python-lsp` | PASS | 63.0s |
| `83f6aad2` (working tree) | `paid-gate.test.sh`, `practice-read-limit.test.sh`, `auth-edge.test.sh`, `auxiliary-pages.test.sh`, `deploy_orchestration_test.py`, `security_gate_test.py` (22 tests) | PASS | 13.0s |
| `83f6aad2` (working tree) | `infra/nginx/Dockerfile` build, `make dev` (rebuilt `apps/api/Dockerfile`), live `nginx` + Playwriter (`/`, `/ege`, `/practice`, `/courses/python`, 0 errors), `make clean` | PASS | 111.0s |

---

## Implementation Notes

- `apps/api/Dockerfile`: bumped the Debian 13 security pins for `libssl3t64`, `openssl`, and `openssl-provider-legacy` from `3.5.7-1~deb13u3` (no longer in Debian trixie-security) to `3.5.10-1~deb13u1` so the API image rebuilds cleanly.
- `scripts/tests/practice-read-limit.test.sh`: updated the `/api/tasks/test/check` rate-limit assertion from `503` to `429` and `/_build/app.js` to `/assets/app.js` to match `I2` and `I3`.

---

## Commit Message

```
fix(change-241): preserve Nginx security headers, cache /assets/, shrink deploy bundle
```
