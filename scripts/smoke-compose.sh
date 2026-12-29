#!/usr/bin/env bash
set -euo pipefail
base="${BASE_URL:-http://127.0.0.1:8080}"
tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT
jar="$tmpdir/cookies"
code() { curl -sS -o "$tmpdir/body" -w '%{http_code}' "$@"; }
for attempt in $(seq 1 40); do
  if curl -fsS "$base/health" >"$tmpdir/health" 2>/dev/null && curl -fsS "$base/api/v1/auth/csrf/" -o /dev/null 2>/dev/null && curl -fsS "$base/login" -o /dev/null 2>/dev/null; then break; fi
  sleep 2
done
curl -fsS "$base/health" | python3 -c 'import json,sys; assert json.load(sys.stdin)["status"] == "healthy"'
curl -fsS -c "$jar" "$base/api/v1/auth/csrf/" -o /dev/null
csrf=$(awk '$6 == "csrftoken" {print $7}' "$jar")
test -n "$csrf"
login_json=$(python3 -c 'import json,os; print(json.dumps({"email":"admin@example.test","password":os.getenv("DEMO_PASSWORD","local-demo-change-me")}))')
login=$(code -b "$jar" -c "$jar" -H "X-CSRFToken: $csrf" -H 'Content-Type: application/json' --data "$login_json" "$base/api/v1/auth/login/")
[ "$login" = 200 ] || { printf 'Admin login returned %s\n' "$login"; exit 1; }
csrf=$(awk '$6 == "csrftoken" {print $7}' "$jar")
customers=$(code -b "$jar" "$base/api/v1/customers/")
[ "$customers" = 200 ] || { echo "Customers: $customers"; exit 1; }
customer_id=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["count"] >= 3; print(d["results"][0]["id"])' "$tmpdir/body")
service_code=$(code -b "$jar" "$base/api/v1/services/")
[ "$service_code" = 200 ]
service_id=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["count"]>=1; print(d["results"][0]["id"])' "$tmpdir/body")
service_customer=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["results"][0]["customer_id"])' "$tmpdir/body")
[ "$(code -b "$jar" "$base/health?service_id=$service_id")" = 200 ]
old_status=$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["service_status"] in ("active","suspended"); print(d["service_status"])' "$tmpdir/body")
if [ "$old_status" = active ]; then new_status=suspended; else new_status=active; fi
[ "$(code -b "$jar" -X PATCH -H "X-CSRFToken: $csrf" -H 'Content-Type: application/json' --data "{\"status\":\"$new_status\"}" "$base/api/v1/services/$service_id/status/")" = 200 ]
[ "$(code -b "$jar" "$base/health?service_id=$service_id")" = 200 ]
python3 -c 'import json,sys; assert json.load(open(sys.argv[1]))["service_status"] == sys.argv[2]' "$tmpdir/body" "$new_status"
[ "$(code -b "$jar" "$base/php/?id=$service_customer")" = 200 ]
[ "$(code "$base/health?service_id=bad")" = 400 ]
[ "$(code "$base/health?service_id=$service_id")" = 401 ]
[ "$(code -b "$jar" -X POST -H "X-CSRFToken: $csrf" "$base/api/v1/auth/logout/")" = 204 ]
printf 'Compose smoke checks passed.\n'
