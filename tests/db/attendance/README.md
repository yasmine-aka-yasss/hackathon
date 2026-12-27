# Attendance integration tests (disposable PostgreSQL)

These tests exercise the attendance migrations and RPCs against a throwaway
PostgreSQL database. They never touch production.

## Requirements

- Docker (the runner starts a disposable `postgres:16` container), or a local
  PostgreSQL with the stubs in `setup.sql` applied.
- `psql` on the host (only used via `docker exec` by `run.sh`).

## Run

```bash
./tests/db/attendance/run.sh
```

The runner:

1. Starts a disposable PostgreSQL 16 container (`ct-pg-test` by default).
2. Creates Supabase-compatible stubs (`auth.users`, `auth.uid()`, roles,
   `storage.buckets`/`storage.objects`) in `setup.sql`.
3. Applies every migration in `supabase/migrations/` to a clean `public` schema.
4. Seeds fixture data (admin, leader, 2 members, invited and deleted users,
   a team, dinners/coffee breaks/activity).
5. Runs `assertions.sql` (duplicates, authorization, invalid tokens, cascade,
   statistics denominator).
6. Runs `scenarios.sql` (edit a schedule item with attendance, then remove it
   with audit/actor/reason and history preservation).
7. Runs two concurrent scans and asserts one `t`/`f`, one record, one audit.

Override the container name/port with `CT_PG_CONTAINER` / `CT_PG_PORT`.

## Files

- `setup.sql` — non-production stubs for plain PostgreSQL.
- `fixture.sql` — resets and seeds test data.
- `assertions.sql` — invariant assertions (raises on failure).
- `scenarios.sql` — edit-after-attendance and removal-with-audit scenarios.
- `concurrent.sql` — one attendance RPC call (run twice concurrently).
- `run.sh` — end-to-end disposable-database runner.

## Notes

- The runner drops and recreates the `public` schema only inside the disposable
  container. It never connects to a Supabase/production database.
- Re-running is safe: the runner recreates the container/public schema each time.

## Manual Next.js UI verification (not automated here)

The repository has no browser/e2e runner installed, so the full UI flow was not
executed in this environment. To verify manually:

1. `npm run dev`, sign in as an admin at `/admin/login`.
2. Open `/admin/qr`, start the camera (or upload/paste a member/team token).
3. Confirm the attendance panel lists every dinner/coffee-break from Schedule
   and shows attended/not-attended correctly.
4. Click "Mark attended"; confirm immediate success and that re-marking is
   prevented (button disappears / shows attended).
5. Open `/admin/attendance`, search the participant, edit an event, then remove
   attendance; confirm the audit row records actor, reason, and preserved create history.
6. Try the same flows as a non-admin member and confirm controls/APIs are denied.

Expected: only staff see marking controls; server RPCs reject non-admin calls
(database-level, verified by `run.sh`).
