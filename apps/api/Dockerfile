# syntax=docker/dockerfile:1

FROM python:3.12-slim@sha256:7a8b475003c4fe15a2cd4e55e5cfc2f3560bdc9333d624f24cdd6d4340fd7a17

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends --only-upgrade \
        bsdutils=1:2.41.5-0+deb13u1 \
        gzip=1.13-1+deb13u1 \
        libblkid1=2.41.5-0+deb13u1 \
        liblastlog2-2=2.41.5-0+deb13u1 \
        liblzma5=5.8.1-1+deb13u2 \
        libmount1=2.41.5-0+deb13u1 \
        libpcre2-8-0=10.46-1~deb13u3 \
        libsmartcols1=2.41.5-0+deb13u1 \
        libssl3t64=3.5.10-1~deb13u1 \
        libsqlite3-0=3.46.1-7+deb13u2 \
        libuuid1=2.41.5-0+deb13u1 \
        login=1:4.16.0-2+really2.41.5-0+deb13u1 \
        mount=2.41.5-0+deb13u1 \
        openssl=3.5.10-1~deb13u1 \
        openssl-provider-legacy=3.5.10-1~deb13u1 \
        perl-base=5.40.1-6+deb13u1 \
        util-linux=2.41.5-0+deb13u1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.12.3@sha256:2d890623d310b57771ce840f0da5eed5fc6d657da05ffaa45d82797b53fa3abc /uv /uvx /bin/

# Change 241: create the runtime user before syncing `.venv` and copying sources so overlayFS
# does not duplicate the entire virtual environment through a late `chown -R /app`.
RUN useradd --no-create-home --uid 1000 appuser \
    && install -d -o appuser -g appuser /app /app/.cache/uv

WORKDIR /app
USER appuser
# No home dir (--no-create-home) — uv otherwise tries to create $HOME/.cache/uv and gets
# EACCES on every `uv run` invocation.
ENV UV_CACHE_DIR=/app/.cache/uv
COPY --chown=appuser:appuser apps/api/pyproject.toml apps/api/uv.lock* ./
RUN uv sync --frozen --no-dev --no-install-project \
    && rm -rf /app/.cache/uv/*

COPY --chown=appuser:appuser apps/api/app ./app
COPY --chown=appuser:appuser apps/api/migrations ./migrations
COPY --chown=appuser:appuser apps/api/alembic.ini apps/api/practice-registry.json apps/api/practice-catalog-topics.json ./
COPY --chown=appuser:appuser --chmod=755 apps/api/entrypoint.sh ./entrypoint.sh
# Change 192: the public offer whose version and hash a payment records
COPY --chown=appuser:appuser content/legal ./legal

ENV PYTHONPATH=/app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health/ready', timeout=3)"
CMD ["./entrypoint.sh"]
