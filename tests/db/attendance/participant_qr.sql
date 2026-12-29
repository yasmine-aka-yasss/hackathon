-- Individual participant QR authorization tests (isolated test DB).
-- Uses the existing attendance fixture (Team A: leader b0, member c0; d0 remains
-- after the removal test). Tokens are passed into DO blocks via custom GUCs
-- because psql does not interpolate variables inside dollar-quoted bodies.
\set ON_ERROR_STOP on

BEGIN;

-- Capture fixture credentials/team token as the table owner.
SELECT token AS t_leader
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
  AND status = 'active'
\gset
SELECT set_config('test.t_leader', :'t_leader', false);

SELECT token AS t_m1
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000c0'
  AND status = 'active'
\gset
SELECT set_config('test.t_m1', :'t_m1', false);

SELECT token AS t_m2
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000d0'
  AND status = 'active'
\gset
SELECT set_config('test.t_m2', :'t_m2', false);

SELECT qr_token AS t_team
FROM public.teams
WHERE id = '11111111-1111-1111-1111-111111111111'
\gset
SELECT set_config('test.t_team', :'t_team', false);

-- ---------------------------------------------------------------------------
-- Backfill/eligibility: team members have credentials, non-members do not
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_leader constant uuid := '00000000-0000-0000-0000-0000000000b0';
  v_m1 constant uuid := '00000000-0000-0000-0000-0000000000c0';
  v_m2 constant uuid := '00000000-0000-0000-0000-0000000000d0';
  v_invited constant uuid := '00000000-0000-0000-0000-0000000000e0';
  v_deleted constant uuid := '00000000-0000-0000-0000-0000000000f0';
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.participant_qr_codes
    WHERE profile_id = v_leader AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Leader has no active individual QR credential';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.participant_qr_codes
    WHERE profile_id = v_m1 AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Member One has no active individual QR credential';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.participant_qr_codes
    WHERE profile_id = v_m2 AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Member Two has no active individual QR credential';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.participant_qr_codes
    WHERE profile_id IN (v_invited, v_deleted)
  ) THEN
    RAISE EXCEPTION 'Non-team members must not have individual QR credentials';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Admin: distinct tokens, correct resolution, invalid/team tokens rejected
-- ---------------------------------------------------------------------------
SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
DECLARE
  v_pid uuid;
  v_leader text := current_setting('test.t_leader');
  v_m1 text := current_setting('test.t_m1');
  v_m2 text := current_setting('test.t_m2');
  v_team text := current_setting('test.t_team');
BEGIN
  IF v_leader = v_m1 OR v_leader = v_m2 OR v_m1 = v_m2 THEN
    RAISE EXCEPTION 'Team members must have different individual QR tokens';
  END IF;
  IF v_leader = v_team OR v_m1 = v_team OR v_m2 = v_team THEN
    RAISE EXCEPTION 'Team token must not be reused as an individual token';
  END IF;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(v_leader);
  IF v_pid <> '00000000-0000-0000-0000-0000000000b0' THEN
    RAISE EXCEPTION 'Leader token resolved to the wrong profile';
  END IF;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(v_m1);
  IF v_pid <> '00000000-0000-0000-0000-0000000000c0' THEN
    RAISE EXCEPTION 'Member One token resolved to the wrong profile';
  END IF;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(v_m2);
  IF v_pid <> '00000000-0000-0000-0000-0000000000d0' THEN
    RAISE EXCEPTION 'Member Two token resolved to the wrong profile';
  END IF;

  BEGIN
    PERFORM public.resolve_participant_qr(repeat('f', 64));
    RAISE EXCEPTION 'Invalid token was accepted';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(v_team);
    RAISE EXCEPTION 'Team token was accepted as an individual credential';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Admin regeneration/revocation rotates tokens and invalidates the old one
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT public.admin_regenerate_participant_qr('00000000-0000-0000-0000-0000000000b0') THEN
    RAISE EXCEPTION 'Admin regeneration failed';
  END IF;
END $$;

RESET ROLE;
SELECT token AS t_leader_new
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
  AND status = 'active'
\gset
SELECT set_config('test.t_leader_new', :'t_leader_new', false);

SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
DECLARE
  v_pid uuid;
  v_old text := current_setting('test.t_leader');
  v_new text := current_setting('test.t_leader_new');
BEGIN
  IF v_new = v_old THEN
    RAISE EXCEPTION 'Regeneration did not rotate the token';
  END IF;

  BEGIN
    PERFORM public.resolve_participant_qr(v_old);
    RAISE EXCEPTION 'Old token still valid after regeneration';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(v_new);
  IF v_pid <> '00000000-0000-0000-0000-0000000000b0' THEN
    RAISE EXCEPTION 'New token resolved to the wrong profile';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT public.admin_revoke_participant_qr(
       '00000000-0000-0000-0000-0000000000b0',
       'test revocation'
     ) THEN
    RAISE EXCEPTION 'Admin revocation failed';
  END IF;
END $$;

RESET ROLE;
SELECT token AS t_leader_revoked
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
\gset
SELECT set_config('test.t_leader_revoked', :'t_leader_revoked', false);

SELECT status AS t_leader_status
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
\gset
SELECT set_config('test.t_leader_status', :'t_leader_status', false);

SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  IF current_setting('test.t_leader_status') <> 'revoked' THEN
    RAISE EXCEPTION 'Credential was not revoked';
  END IF;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_revoked'));
    RAISE EXCEPTION 'Revoked token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_new'));
    RAISE EXCEPTION 'Previous active token still valid after revocation';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

-- Admin can restore a revoked credential with a new token.
DO $$
BEGIN
  IF NOT public.admin_regenerate_participant_qr('00000000-0000-0000-0000-0000000000b0') THEN
    RAISE EXCEPTION 'Admin re-regeneration failed';
  END IF;
END $$;

RESET ROLE;
SELECT token AS t_leader_active
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
  AND status = 'active'
\gset
SELECT set_config('test.t_leader_active', :'t_leader_active', false);

SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
DECLARE
  v_pid uuid;
BEGIN
  IF current_setting('test.t_leader_active') = current_setting('test.t_leader_revoked') THEN
    RAISE EXCEPTION 'Re-registration did not rotate the token';
  END IF;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_revoked'));
    RAISE EXCEPTION 'Revoked token still valid after re-registration';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(current_setting('test.t_leader_active'));
  IF v_pid <> '00000000-0000-0000-0000-0000000000b0' THEN
    RAISE EXCEPTION 'Re-registered token resolved to the wrong profile';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Member: own QR only; admin management denied; self-regeneration works
-- ---------------------------------------------------------------------------
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000c0', 'role', 'authenticated')::text,
  false
);

SELECT out_token AS t_m1_after_self_read
FROM public.get_my_participant_qr()
\gset
SELECT set_config('test.t_m1_after_self_read', :'t_m1_after_self_read', false);

DO $$
BEGIN
  IF current_setting('test.t_m1_after_self_read') IS NULL THEN
    RAISE EXCEPTION 'Member could not read own QR';
  END IF;
  IF current_setting('test.t_m1_after_self_read') <> current_setting('test.t_m1') THEN
    RAISE EXCEPTION 'Member read a token that is not their own';
  END IF;
  IF current_setting('test.t_m1_after_self_read') = current_setting('test.t_leader') THEN
    RAISE EXCEPTION 'Member read the leader token';
  END IF;

  BEGIN
    PERFORM public.admin_regenerate_participant_qr('00000000-0000-0000-0000-0000000000b0');
    RAISE EXCEPTION 'Member could admin-regenerate another participant';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.admin_revoke_participant_qr('00000000-0000-0000-0000-0000000000b0');
    RAISE EXCEPTION 'Member could admin-revoke another participant';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m1'));
    RAISE EXCEPTION 'Member could resolve a QR token';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- Self-regeneration rotates the member's own token.
SELECT out_token AS t_m1_new
FROM public.regenerate_my_participant_qr()
\gset
SELECT set_config('test.t_m1_new', :'t_m1_new', false);

DO $$
DECLARE
  v_pid uuid;
BEGIN
  IF current_setting('test.t_m1_new') = current_setting('test.t_m1') THEN
    RAISE EXCEPTION 'Self-regeneration did not rotate the token';
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
    false
  );

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m1'));
    RAISE EXCEPTION 'Old self-regenerated token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  SELECT profile_id INTO v_pid FROM public.resolve_participant_qr(current_setting('test.t_m1_new'));
  IF v_pid <> '00000000-0000-0000-0000-0000000000c0' THEN
    RAISE EXCEPTION 'New self-regenerated token resolved to the wrong profile';
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000c0', 'role', 'authenticated')::text,
    false
  );
END $$;

-- ---------------------------------------------------------------------------
-- Removed team member: credential revoked/rotated, no membership, no resolution
-- ---------------------------------------------------------------------------
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000b0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  PERFORM public.remove_member(
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-0000000000c0'
  );
END $$;

RESET ROLE;
SELECT token AS t_m1_removed
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000c0'
\gset
SELECT set_config('test.t_m1_removed', :'t_m1_removed', false);

SELECT status AS t_m1_removed_status
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000c0'
\gset
SELECT set_config('test.t_m1_removed_status', :'t_m1_removed_status', false);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000c0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_my_participant_qr();
    RAISE EXCEPTION 'Removed member could still read their QR';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  IF current_setting('test.t_m1_removed_status') <> 'revoked' THEN
    RAISE EXCEPTION 'Removed member credential was not revoked';
  END IF;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m1_new'));
    RAISE EXCEPTION 'Removed member token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m1_removed'));
    RAISE EXCEPTION 'Revoked removed-member token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Disqualified team: credentials revoked and resolution/view rejected
-- ---------------------------------------------------------------------------
RESET ROLE;
SELECT token AS t_leader_pre_disq
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
  AND status = 'active'
\gset
SELECT set_config('test.t_leader_pre_disq', :'t_leader_pre_disq', false);

UPDATE public.teams
SET status = 'disqualified'
WHERE id = '11111111-1111-1111-1111-111111111111';

RESET ROLE;
SELECT token AS t_leader_disq
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000b0'
\gset
SELECT set_config('test.t_leader_disq', :'t_leader_disq', false);

SELECT token AS t_m2_disq
FROM public.participant_qr_codes
WHERE profile_id = '00000000-0000-0000-0000-0000000000d0'
\gset
SELECT set_config('test.t_m2_disq', :'t_m2_disq', false);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_pre_disq'));
    RAISE EXCEPTION 'Disqualified team leader token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m2'));
    RAISE EXCEPTION 'Disqualified team member token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_disq'));
    RAISE EXCEPTION 'Revoked disqualified leader token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_m2_disq'));
    RAISE EXCEPTION 'Revoked disqualified member token still valid';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000b0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_my_participant_qr();
    RAISE EXCEPTION 'Disqualified team member could read their QR';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- Restoring the team status must not silently restore revoked credentials.
RESET ROLE;
UPDATE public.teams
SET status = 'registered'
WHERE id = '11111111-1111-1111-1111-111111111111';

SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_leader_disq'));
    RAISE EXCEPTION 'Revoked credential was restored when team was re-registered';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000b0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.get_my_participant_qr();
    RAISE EXCEPTION 'Revoked credential was reactivated when team was re-registered';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Team QR still verifies; scanning it creates no attendance/individual credentials
-- ---------------------------------------------------------------------------
RESET ROLE;
SELECT count(*) AS att_before
FROM public.attendance_records
\gset
SELECT set_config('test.att_before', :'att_before', false);

SELECT count(*) AS qr_before
FROM public.participant_qr_codes
\gset
SELECT set_config('test.qr_before', :'qr_before', false);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
DECLARE
  v jsonb;
BEGIN
  v := public.verify_ticket_token(current_setting('test.t_team'));
  IF (v->>'found')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'Existing team QR verification failed';
  END IF;
  IF v->'team'->>'name' <> 'Team A' THEN
    RAISE EXCEPTION 'Team verification returned the wrong team';
  END IF;
  IF (v->'team'->>'member_count')::int <> 2 THEN
    RAISE EXCEPTION 'Team verification member count is wrong after removal';
  END IF;

  PERFORM public.scan_attendance(current_setting('test.t_team'));

  BEGIN
    PERFORM public.resolve_participant_qr(current_setting('test.t_team'));
    RAISE EXCEPTION 'Team token was accepted as an individual credential';
  EXCEPTION WHEN no_data_found THEN NULL;
  END;
END $$;

RESET ROLE;
SELECT count(*) AS att_after
FROM public.attendance_records
\gset
SELECT set_config('test.att_after', :'att_after', false);

SELECT count(*) AS qr_after
FROM public.participant_qr_codes
\gset
SELECT set_config('test.qr_after', :'qr_after', false);

DO $$
BEGIN
  IF current_setting('test.att_before') <> current_setting('test.att_after') THEN
    RAISE EXCEPTION 'Team QR scan created attendance records';
  END IF;
  IF current_setting('test.qr_before') <> current_setting('test.qr_after') THEN
    RAISE EXCEPTION 'Team QR scan created individual QR credentials';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Direct table access: anon/authenticated denied; service_role allowed
-- ---------------------------------------------------------------------------
RESET ROLE;
SET ROLE anon;

DO $$
BEGIN
  BEGIN
    PERFORM (SELECT count(*) FROM public.participant_qr_codes);
    RAISE EXCEPTION 'anon could read participant_qr_codes directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.participant_qr_codes (profile_id, token)
    VALUES ('00000000-0000-0000-0000-0000000000e0', repeat('a', 64));
    RAISE EXCEPTION 'anon could insert participant_qr_codes directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.get_my_participant_qr();
    RAISE EXCEPTION 'anon could execute get_my_participant_qr';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

RESET ROLE;
SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000c0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM (SELECT count(*) FROM public.participant_qr_codes);
    RAISE EXCEPTION 'authenticated could read participant_qr_codes directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.participant_qr_codes (profile_id, token)
    VALUES ('00000000-0000-0000-0000-0000000000c0', repeat('b', 64));
    RAISE EXCEPTION 'authenticated could insert participant_qr_codes directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

RESET ROLE;
SET ROLE service_role;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.participant_qr_codes) < 1 THEN
    RAISE EXCEPTION 'service_role could not read participant_qr_codes';
  END IF;
END $$;

RESET ROLE;
ROLLBACK;