#!/usr/bin/env bash
set -euo pipefail

# Reproducible attendance integration test against a disposable PostgreSQL 16
# container. Does not touch any production database.
DIR="$(cd "$(dirname "$0")" && pwd)"
CONTAINER="${CT_PG_CONTAINER:-ct-pg-test}"
IMAGE="${POSTGRES_IMAGE:-postgres:16}"
PORT="${CT_PG_PORT:-55433}"

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

if ! docker info >/dev/null 2>&1; then
  echo "Docker is required to run the disposable integration test." >&2
  exit 1
fi

docker run -d --name "$CONTAINER" -e POSTGRES_PASSWORD=postgres -p "${PORT}:5432" "$IMAGE" >/dev/null
for _ in $(seq 1 30); do
  docker exec "$CONTAINER" pg_isready -U postgres -q && break
  sleep 1
done

psql_docker() {
  docker exec -i "$CONTAINER" psql -U postgres -v ON_ERROR_STOP=1 "$@"
}

echo "== setting up stubs"
psql_docker -f - < "$DIR/setup.sql"

echo "== applying migrations (clean public schema)"
docker exec -i "$CONTAINER" psql -U postgres -v ON_ERROR_STOP=1 -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT USAGE ON SCHEMA public TO anon, authenticated;"
for f in "$(cd "$DIR/../../.." && pwd)"/supabase/migrations/*.sql; do
  echo " - $(basename "$f")"
  docker exec -i "$CONTAINER" psql -U postgres -v ON_ERROR_STOP=1 -f - < "$f" >/dev/null
done

echo "== fixture"
psql_docker -f - < "$DIR/fixture.sql" >/dev/null

echo "== assertions"
psql_docker -f - < "$DIR/assertions.sql"

echo "== role-based authorization"
psql_docker -f - < "$DIR/authorization.sql" >/dev/null

echo "== edit/removal scenarios"
psql_docker -f - < "$DIR/scenarios.sql"

echo "== concurrent scans"
# Two simultaneous scans of the same participant/event: expect one true, one false,
# exactly one attendance record and exactly one create audit row.
docker exec -i "$CONTAINER" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL' >/dev/null
TRUNCATE public.attendance_audit, public.attendance_records CASCADE;
SQL

( docker exec -i "$CONTAINER" psql -U postgres -t -A -f - < "$DIR/concurrent.sql" 2>/dev/null | grep -E '^(t|f)$' > /tmp/att-out1 ) &
( docker exec -i "$CONTAINER" psql -U postgres -t -A -f - < "$DIR/concurrent.sql" 2>/dev/null | grep -E '^(t|f)$' > /tmp/att-out2 ) &
wait
out1="$(cat /tmp/att-out1)"
out2="$(cat /tmp/att-out2)"
counts="$(docker exec -i "$CONTAINER" psql -U postgres -t -A -c "
  SELECT (SELECT count(*) FROM public.attendance_records
          WHERE profile_id='00000000-0000-0000-0000-0000000000b0'
            AND schedule_item_id='22222222-2222-2222-2222-222222222221')
      || ' record(s), ' ||
        (SELECT count(*) FROM public.attendance_audit
          WHERE profile_id='00000000-0000-0000-0000-0000000000b0'
            AND schedule_item_id='22222222-2222-2222-2222-222222222221'
            AND action='create') || ' create audit(s)';")"

echo "scan results: $out1 / $out2"
echo "counts: $counts"

if [[ "$out1" == "t" && "$out2" == "f" || "$out1" == "f" && "$out2" == "t" ]] \
   && [[ "$counts" == "1 record(s), 1 create audit(s)" ]]; then
  echo "PASS: concurrency verified"
else
  echo "FAIL: concurrency did not produce one record and one audit" >&2
  exit 1
fi

echo "== individual participant QR"
psql_docker -f - < "$DIR/participant_qr.sql"

echo "== meal schedule categories"
psql_docker -f - < "$DIR/schedule_meals.sql"

echo "ALL INTEGRATION TESTS PASSED"
