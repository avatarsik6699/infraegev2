# CHANGE 242 — Billing reliability, fast asset entitlement gate, and DB indexes

<!-- TOKEN BUDGET: keep this file under 10,000 tokens. Be concise. -->

## Change Metadata

| Field | Value |
|-------|-------|
| Change | `242` |
| Slug | `billing-entitlement-db-hardening` |
| Title | Billing reliability, fast asset entitlement gate, and DB indexes |
| Status | `archived` |
| Branch | `feature/242-billing-entitlement-db-hardening` |

---

## Goal

Harden the live billing and entitlement backend: eliminate `MissingGreenlet` via `expire_on_commit=False` and fix `AccountDb`'s 8s request-lifetime timeout conflicting with 10s Robokassa / 5s SMTP calls; prevent double-refund races, partial-refund completion drift, replayed webhook fetches, concurrent `checkout` 503s, and premature expiration of in-flight Robokassa holds; accelerate the `GET /api/access/asset` Nginx `auth_request` hot path with collapsed queries, short-TTL caching (with instant invalidation), and buffered `paid_chunks` flushing; and add additive indexes for hot billing and task-skill queries (`242_01`).

---

## Backlog

### Backend
- [x] `B1` Add `async_session(engine)` (`expire_on_commit=False`) and `pool_timeout=5` in `apps/api/app/core/database.py`; remove the handler-wide `asyncio.timeout(8)` around `AccountDb` and remove `.with_for_update()` from read-only `GET /api/auth/provider/pending` in `apps/api/app/modules/account/api.py` — _Depends on:_ —
- [x] `B2` Harden billing transactions and jobs (`apps/api/app/modules/billing/`): handle concurrent `checkout` `idempotency_key` `IntegrityError` via savepoint; short-circuit already-`"processed"` `ProviderEvent` replays; guard `execute_refund` against double-submission via pre-network status transition and cap/complete partial refunds via `remainder_kopecks`; validate JSON dict responses in `Robokassa.refund`/`refund_state`; distinguish unstarted (`Code=3`/`5`) from in-flight holds (`Code=20`/`50`/`80`) in `settle_open` and exclude `manual:*` refunds from false `reconcile` mismatch alerts — _Depends on:_ B1
- [x] `B3` Optimize `GET /api/access/asset` (`apps/api/app/modules/entitlement/`, `apps/api/app/main.py`, cache invalidation hooks in `account`/`billing`): collapse `resolve()` from 5 queries to 3 (`bool_or` + single restriction query), add bounded 15s in-memory asset access cache with immediate invalidation on grant/revoke/restriction/logout, and buffer `paid_chunks` writes asynchronously with lifespan flush — _Depends on:_ B1

### Data
- [x] `D1` Add additive migration `apps/api/migrations/versions/242_01_billing_and_skill_indexes.py` (`ix_billing_payment_paid_at`, `ix_billing_refund_payment_id`, `ix_billing_refund_status_completed`, `ix_task_skills` GIN), mirror indexes on ORM models, and advance schema metadata (`SCHEMA_REVISION`, `infra/database-schema`, `docker-dev-lifecycle.sh`, `application-db-release.sh`, `bundle.py`, `deploy-preflight.test.sh`, `docs/STACK.md`) — _Depends on:_ —

### Other
- [x] `T1` Add focused pytest tests for concurrent `checkout` idempotency, replayed webhook short-circuit, `execute_refund` race/partial-refund completion, `Robokassa` non-dict JSON & `Code=50` hold preservation, manual-refund `reconcile` skip, and `/api/access/asset` caching/invalidation/buffered counter — _Depends on:_ B1, B2, B3, D1

---

## Files

### Create / modify
~~~
docs/changes/242-billing-entitlement-db-hardening.md
docs/STACK.md
infra/database-schema
apps/api/app/main.py
apps/api/app/core/database.py
apps/api/app/modules/account/api.py
apps/api/app/modules/account/restrictions.py
apps/api/app/modules/account/service.py
apps/api/app/modules/billing/api.py
apps/api/app/modules/billing/jobs.py
apps/api/app/modules/billing/models.py
apps/api/app/modules/billing/provider/fake.py
apps/api/app/modules/billing/provider/port.py
apps/api/app/modules/billing/provider/robokassa.py
apps/api/app/modules/billing/service.py
apps/api/app/modules/entitlement/api.py
apps/api/app/modules/entitlement/service.py
apps/api/app/modules/practice/models.py
apps/api/migrations/versions/242_01_billing_and_skill_indexes.py
apps/api/tests/test_billing.py
apps/api/tests/test_devices_restrictions.py
apps/api/tests/test_robokassa.py
scripts/docker-dev-lifecycle.sh
scripts/lib/application-db-release.sh
scripts/lib/application_db/bundle.py
scripts/tests/deploy-preflight.test.sh
~~~

### Do NOT touch
- `apps/web/src/` (covered by Changes 243–244)
- `infra/nginx/` (shipped in Change 241)
- `docs/SPEC.md` (no product/spec-level contract changes)

---

## Contracts

See `docs/SPEC.md` §3–§4, §6–§7 and the Files list above. Do not hand-copy the schema, endpoints, types, or env vars into this file — the codebase and `SPEC.md` are the source of truth; this file only tracks what to build and what's left.

---

## Gate Checks

> Critical Gate runs once per `/work` target set; default `/ship` reruns only invalidated checks;
> Full Gate only with explicit `--full`. Commands: [docs/STACK.md](../../STACK.md); selection:
> `python3 scripts/gate.py affected`. Record change-specific overrides here, or `None`.

Run focused API suites (`test_robokassa.py`, `test_billing.py`, `test_devices_restrictions.py`, `test_minimal_bank.py`), `deploy-preflight.test.sh`, `application_db_test.py`, `make dev` (validates `alembic upgrade head && alembic check` on local dev DB), and Playwriter smoke on `http://localhost:8080`.

### Gate evidence

<!-- Filled by /work from the gate.py summary; /ship compares the diff since this HEAD. -->

| HEAD | Groups / focused checks | Result | Seconds |
|------|-------------------------|--------|---------|
| `90484753` (working tree) | `format`, `python-format`, `shell-lint`, `api-lint`, `api-typecheck`, `host-ruff`, `host-python`, `docs-links`, `infra-config`, `api-contract`, `python-lsp` | PASS | 53.0s |
| `90484753` (working tree) | `test_robokassa.py` (14), `test_billing.py` (9), `test_devices_restrictions.py` (4), `deploy-preflight.test.sh`, `application_db_test.py` (12) | PASS | 204.0s |
| `90484753` (working tree) | `make dev` (`198_01 -> 242_01` upgrade + `alembic check` + 4 live indexes verified), Playwriter (`/practice`, `/ege/16-rekursiya`, `/pricing`), `make clean` | PASS | 52.0s |

---

## Implementation Notes

- Before deploying `242_01` to production via `/ship --release`, run the standard exact-SHA Schema Transition Attestation (`docs/runbooks/backup-restore.md#schema-transition-attestation`) because `infra/database-schema` advances from `198_01` to `242_01`.
- `GET /api/access` stays uncached (live DB truth in 3 queries instead of 5); the 15s in-process TTL cache + buffered `paid_chunks` counter applies specifically to the Nginx `auth_request` hot path (`GET /api/access/asset`), cutting warm asset checks to `< 1 ms`.

---

## Commit Message

```
fix(change-242): harden billing, optimize /api/access/asset, add DB indexes (242_01)
```
