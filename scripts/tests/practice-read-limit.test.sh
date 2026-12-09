#!/usr/bin/env bash
# Host assertions against disposable Nginx and stub upstreams; no application DB.
set -euo pipefail
repo_dir=$(cd "$(dirname "$0")/../.." && pwd)
test_dir=$(mktemp -d /tmp/infraege-read-limit.XXXXXX)
container_name="infraege-read-limit-test-$$"
cleanup() {
  docker rm -f "$container_name" >/dev/null 2>&1 || true
  rm -rf "$test_dir"
}
trap cleanup EXIT
mkdir "$test_dir/conf.d" "$test_dir/cert"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=kodumka.ru \
  -keyout "$test_dir/cert/privkey.pem" -out "$test_dir/cert/fullchain.pem" >/dev/null 2>&1
cat > "$test_dir/conf.d/upstream.conf" <<'NGINX'
server {
  listen 3000;
  listen 8000;
  location / { return 204; }
}
NGINX
nginx_image=$(sed -n 's/^FROM //p' "$repo_dir/infra/nginx/Dockerfile")
for profile in infraege.conf infraege.prod.conf; do
  cp "$repo_dir/infra/nginx/conf.d/$profile" "$test_dir/conf.d/app.conf"
  container_port=80
  scheme=http
  if [[ $profile == infraege.prod.conf ]]; then container_port=443; scheme=https; fi
  docker run --rm -d --name "$container_name" -p "127.0.0.1::$container_port" \
    --add-host web:127.0.0.1 --add-host api:127.0.0.1 \
    -v "$repo_dir/infra/nginx/nginx.conf:/etc/nginx/nginx.conf:ro" \
    -v "$test_dir/conf.d:/etc/nginx/conf.d:ro" \
    -v "$repo_dir/infra/nginx/snippets:/etc/nginx/snippets:ro" \
    -v "$test_dir/cert:/etc/letsencrypt/live/infraege.ru:ro" \
    -v "$test_dir/cert:/etc/letsencrypt/live/kodumka.ru:ro" \
    "$nginx_image" >/dev/null
  port=$(docker port "$container_name" "$container_port" | cut -d: -f2)
  for _attempt in {1..30}; do
    if curl -ks --max-time 1 -H 'Host: kodumka.ru' "$scheme://127.0.0.1:$port/health" >/dev/null; then break; fi
    sleep 0.2
  done
  docker exec "$container_name" nginx -t
  python3 - "$scheme://127.0.0.1:$port" <<'PY'
import concurrent.futures
import ssl
import sys
import urllib.error
import urllib.request

# Disposable self-signed fixture only; production config and certificate paths are unchanged.
base = sys.argv[1]
context = ssl._create_unverified_context()
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({}),
    urllib.request.HTTPSHandler(context=context),
    NoRedirect(),
)

def response_info(path):
    request = urllib.request.Request(base + path, headers={"Host": "kodumka.ru"})
    try:
        with opener.open(request, timeout=5) as response:
            return response.status, response.headers.get("Location")
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get("Location")

def status(path):
    return response_info(path)[0]

# Change 249: trailing slashes on non-root public HTML paths consolidate in one 301 hop.
code, location = response_info("/courses/?ref=nav")
assert code == 301 and location and location.endswith("/courses?ref=nav"), (code, location)
code, location = response_info("/ege/16-rekursiya/")
assert code == 301 and location and location.endswith("/ege/16-rekursiya"), (code, location)
# Change 250: retired topic 23 «Анализ графов» answers 410 Gone in one hop.
for retired_path in ("/ege/23-analiz-grafov", "/ege/23-analiz-grafov/", "/ege/23-analiz-grafov/graf-i-put"):
    assert status(retired_path) == 410, retired_path

assert status("/practice?limit=100") == 204
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
    assert set(pool.map(status, [f"/_serverFn/task?id={i}" for i in range(100)])) == {204}
# API reads and server functions share the tighter practice_reads budget.
paths = ["/_serverFn/task?id=x", "/api/tasks", "/api/tasks/facets",
         "/api/topics/practice-summary", "/api/learning-materials/topic/x/practice"]
for path in paths:
    with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
        codes = list(pool.map(status, [path] * 20))
    assert 429 in codes, (path, codes)
# Change 194 / 249: public HTML crawl paths (including /practice and /practice/$taskId) keep
# their wider page_reads budget, untouched by an exhausted API read budget.
crawl = ["/ege/topic", "/courses/python", "/practice", "/practice/task-1",
         "/sitemap.xml", "/sitemap-static.xml", "/sitemap-practice/1.xml"]
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
    assert set(pool.map(status, [crawl[i % len(crawl)] for i in range(150)])) == {204}
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
    assert 429 in list(pool.map(status, ["/ege/topic"] * 120))
for path in ["/", "/privacy", "/assets/app.js", "/fonts/test.woff2", "/health"]:
    assert status(path) == 204, path
# Read exhaustion does not exhaust the independently protected checker.
assert status("/api/tasks/test/check") == 204
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
    assert 429 in list(pool.map(status, ["/api/tasks/test/check"] * 20))
print("100-task burst, shared read limit, crawl budget, unaffected assets/health and independent checker: PASS")
PY
  docker rm -f "$container_name" >/dev/null
done
