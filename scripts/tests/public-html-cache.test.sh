#!/usr/bin/env bash
# Isolated Nginx contract (Change 253): safe anonymous public HTML proxy_cache.
set -euo pipefail
repo_dir=$(cd "$(dirname "$0")/../.." && pwd)
test_dir=$(mktemp -d /tmp/infraege-html-cache.XXXXXX)
container_name="infraege-html-cache-test-$$"
cleanup() {
  docker rm -f "$container_name" >/dev/null 2>&1 || true
  rm -rf "$test_dir"
}
trap cleanup EXIT

mkdir "$test_dir/conf.d" "$test_dir/cert"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=kodumka.ru \
  -keyout "$test_dir/cert/privkey.pem" -out "$test_dir/cert/fullchain.pem" >/dev/null 2>&1
cp "$repo_dir/infra/nginx/conf.d/infraege.prod.conf" "$test_dir/conf.d/app.conf"

cat >"$test_dir/conf.d/upstream.conf" <<'NGINX'
server {
  listen 8000;
  access_log off;
  location / { return 200 "api"; }
}
server {
  listen 3000;
  access_log off;
  location = /ege/10-poisk-v-tekstovom-processore/oblast-i-snoski {
    add_header Content-Type "text/html; charset=utf-8";
    return 200 "<html>topic10-$request_id</html>";
  }
  location = /practice/ege-10 {
    add_header Content-Type "text/html; charset=utf-8";
    return 200 "<html>hub10-$request_id</html>";
  }
  location = /ege/25-deliteli-i-maski/praktika {
    add_header Content-Type "text/html; charset=utf-8";
    add_header Cache-Control "private, no-store";
    return 200 "<html>private-$request_id</html>";
  }
  location = /pricing {
    add_header Content-Type "text/html; charset=utf-8";
    add_header Set-Cookie "flash=1; Path=/";
    return 200 "<html>cookie-$request_id</html>";
  }
  location / {
    add_header Content-Type "text/html; charset=utf-8";
    return 200 "<html>other-$request_id</html>";
  }
}
NGINX

nginx_image=$(sed -n 's/^FROM //p' "$repo_dir/infra/nginx/Dockerfile")
docker run -d --name "$container_name" -p 127.0.0.1::443 \
  --add-host web:127.0.0.1 --add-host api:127.0.0.1 \
  -v "$repo_dir/infra/nginx/nginx.conf:/etc/nginx/nginx.conf:ro" \
  -v "$test_dir/conf.d:/etc/nginx/conf.d:ro" \
  -v "$repo_dir/infra/nginx/snippets:/etc/nginx/snippets:ro" \
  -v "$test_dir/cert:/etc/letsencrypt/live/infraege.ru:ro" \
  -v "$test_dir/cert:/etc/letsencrypt/live/kodumka.ru:ro" \
  "$nginx_image" >/dev/null
port=$(docker port "$container_name" 443 | cut -d: -f2)
for _ in {1..30}; do
  if curl -ks --max-time 1 -H 'Host: kodumka.ru' "https://127.0.0.1:$port/health" >/dev/null; then break; fi
  sleep 0.2
done
docker exec "$container_name" nginx -t

base="https://127.0.0.1:$port"
cache_header() {
  curl -ksD - -o /dev/null -H 'Host: kodumka.ru' "$@" \
    | tr -d '\r' | awk -F': ' 'tolower($1)=="x-cache-status"{print $2}'
}
expect() {
  local want=$1 got=$2 what=$3
  [[ $got == "$want" ]] || { echo "$what: expected '$want', got '$got'" >&2; exit 1; }
}

# 1. Anonymous allowlisted lesson page: MISS -> HIT and preserves CSP header
expect "MISS" "$(cache_header "$base/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski")" "lesson 1st req"
expect "HIT"  "$(cache_header "$base/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski")" "lesson 2nd req"
csp=$(curl -ksD - -o /dev/null -H 'Host: kodumka.ru' "$base/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski" | grep -i '^content-security-policy:' || true)
[[ -n $csp ]] || { echo "security-headers.conf lost on cached location /" >&2; exit 1; }

# 2. Practice hub: MISS -> HIT
expect "MISS" "$(cache_header "$base/practice/ege-10")" "hub 1st req"
expect "HIT"  "$(cache_header "$base/practice/ege-10")" "hub 2nd req"

# 3. Session cookie MUST bypass even when entry is already cached
expect "BYPASS" "$(cache_header -H 'Cookie: __Host-kodumka_session=secret' "$base/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski")" "prod session cookie bypass"
expect "BYPASS" "$(cache_header -H 'Cookie: kodumka_session=devsecret' "$base/practice/ege-10")" "dev session cookie bypass"

# 4. Query string, /account, /sign-in, /_serverFn/ MUST bypass
expect "BYPASS" "$(cache_header "$base/practice?q=test")" "query string bypass"
expect "BYPASS" "$(cache_header "$base/account")" "account bypass"
expect "BYPASS" "$(cache_header "$base/sign-in")" "sign-in bypass"
expect "BYPASS" "$(cache_header "$base/_serverFn/test")" "serverFn bypass"

# 5. Upstream Cache-Control: private, no-store MUST NOT be cached
expect "MISS" "$(cache_header "$base/ege/25-deliteli-i-maski/praktika")" "private upstream 1st"
expect "MISS" "$(cache_header "$base/ege/25-deliteli-i-maski/praktika")" "private upstream 2nd"

# 6. Upstream Set-Cookie MUST NOT be cached
expect "MISS" "$(cache_header "$base/pricing")" "set-cookie upstream 1st"
expect "MISS" "$(cache_header "$base/pricing")" "set-cookie upstream 2nd"

echo "public-html-cache.test.sh: all assertions passed"
