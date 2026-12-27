# Attendance architecture: single-hackathon scope and multi-hackathon path

## Current architecture (as implemented)

- There is exactly one event/season. `public.event_settings` has a single row
  (`id = 1`) and is the global source of truth for reveal/deadline/times.
- `public.schedule_items` is the global activity list. Dinner and coffee-break
  events are identified by `category IN ('dinner','coffee_break')`; their UUIDs
  are the event identifiers used by attendance.
- `public.profiles` and `public.teams` are global. A participant is identified
  by `profiles.id`; a team by `teams.id` with a 64-hex QR token.
- `public.attendance_records(profile_id, schedule_item_id, ...)` with a unique
  constraint on `(profile_id, schedule_item_id)` prevents duplicates. The QR
  scanner resolves a team token to a participant server-side; the client never
  supplies a profile/event ID.
- `public.attendance_audit` records create/delete/correct actions with the
  acting profile and optional note. Its `attendance_record_id` FK is
  `ON DELETE SET NULL` so audit history survives removal of a record.
- RPCs are `SECURITY DEFINER` with `search_path = ''`, admin-gated where needed,
  and granted only to `authenticated`; `anon` has no execute rights.
- Statistics denominator is non-admin participants in `team_members`, i.e.
  registered team members (leaders and members). Invited users who have not
  joined and deleted profiles are excluded via the join/cascade/role filter.

## What would be required for multi-hackathon isolation

1. **Event/season entity**: add `hackathons` (or `events`) with a stable UUID and
   a short code; reference it from `event_settings` (single active per event),
   `schedule_items`, `teams`, `profiles`, `attendance_records`, and
   `attendance_audit`.
2. **Tenant scoping**: every attendance table gets `hackathon_id NOT NULL` and
   composite foreign keys/unique constraints scoped to it, e.g.
   `UNIQUE (hackathon_id, profile_id, schedule_item_id)`, and
   `(hackathon_id, schedule_item_id)` FKs. Existing single-row assumptions
   (`id = 1`) must be replaced by the caller's active event.
3. **Token scoping**: team QR tokens must be globally unique but attendance RPCs
   must resolve the event from the team/profile, not from a client-supplied
   event ID. If tokens are per-event, include the event in the token or verify
   the team belongs to the authenticated/admin's active event.
4. **Authorization**: admin/staff roles need event scoping (`is_admin_of(event)`)
   and RLS policies with `hackathon_id` predicates; cross-event access must
   raise `42501`/`42502`, not silently return empty data.
5. **RPC signatures**: add `p_hackathon_id` (or derive it server-side from the
   authenticated user's active event) to every attendance RPC and stats query;
   reject mismatched event/profile/schedule combinations.
6. **Statistics**: per-event denominators and per-event counts must be filtered
   by `hackathon_id`; current global queries must be partitioned.
7. **Migrations/data migration**: backfill a default hackathon, add columns with
   NOT NULL/backfill, then add constraints; existing attendance rows must map to
   the correct event (use schedule or settings season mapping).
8. **Tests**: add cross-hackathon cases (same profile/event IDs in two events,
   token from event A cannot record attendance in event B), per-event stats,
   and concurrent writes across events.

Until then, the system is single-event by design: queries intentionally do not
filter by an event, and all teams/profiles belong to the one event.
