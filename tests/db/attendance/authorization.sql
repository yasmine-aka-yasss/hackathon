-- Attendance role-based authorization tests (isolated test DB).
--
-- These run as postgres but switch to anon/authenticated/service_role so that
-- RLS, table privileges and function ACLs are actually enforced. All changes
-- are rolled back at the end.

\set ON_ERROR_STOP on

BEGIN;

-- ---------------------------------------------------------------------------
-- Baseline: RLS enabled and no direct table privileges for client roles
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_priv text;
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.attendance_records'::regclass) THEN
    RAISE EXCEPTION 'attendance_records: RLS is not enabled';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.attendance_audit'::regclass) THEN
    RAISE EXCEPTION 'attendance_audit: RLS is not enabled';
  END IF;

  FOREACH v_priv IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
    IF has_table_privilege('anon', 'public.attendance_records', v_priv)
       OR has_table_privilege('authenticated', 'public.attendance_records', v_priv) THEN
      RAISE EXCEPTION 'attendance_records: % privilege still granted to anon/authenticated', v_priv;
    END IF;
    IF has_table_privilege('anon', 'public.attendance_audit', v_priv)
       OR has_table_privilege('authenticated', 'public.attendance_audit', v_priv) THEN
      RAISE EXCEPTION 'attendance_audit: % privilege still granted to anon/authenticated', v_priv;
    END IF;
  END LOOP;

  -- Read RPCs remain executable by authenticated (the in-function admin check
  -- is what authorizes them), but not by anon.
  IF NOT has_function_privilege('authenticated', 'public.attendance_stats()', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated must still be able to execute attendance_stats';
  END IF;
  IF has_function_privilege('anon', 'public.attendance_stats()', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon must not execute attendance_stats';
  END IF;

  -- Legacy probe RPCs must no longer be executable by authenticated/anon.
  IF has_function_privilege('authenticated', 'public.attendance_events(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'attendance_events must not be executable by authenticated';
  END IF;
  IF has_function_privilege('anon', 'public.attendance_status(uuid, uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'attendance_status must not be executable by anon';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Non-admin: no read RPC access
-- ---------------------------------------------------------------------------
SET ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000c0', 'role', 'authenticated')::text,
  false
);

DO $$
BEGIN
  BEGIN
    PERFORM public.attendance_stats();
    RAISE EXCEPTION 'non-admin could read attendance_stats';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.participant_attendance_history('00000000-0000-0000-0000-0000000000c0');
    RAISE EXCEPTION 'non-admin could read participant_attendance_history';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.attendance_audit_history(10);
    RAISE EXCEPTION 'non-admin could read attendance_audit_history';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.scan_attendance('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    RAISE EXCEPTION 'non-admin could read scan_attendance';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Non-admin: no write RPC access
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  BEGIN
    PERFORM public.record_attendance_token(
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      '22222222-2222-2222-2222-222222222222'
    );
    RAISE EXCEPTION 'non-admin could record attendance';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.mark_attendance(
      '00000000-0000-0000-0000-0000000000c0',
      '22222222-2222-2222-2222-222222222222'
    );
    RAISE EXCEPTION 'non-admin could mark attendance';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.remove_attendance(
      '00000000-0000-0000-0000-0000000000c0',
      '22222222-2222-2222-2222-222222222221',
      'x'
    );
    RAISE EXCEPTION 'non-admin could remove attendance';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Non-admin: legacy probe RPCs are revoked
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  BEGIN
    PERFORM public.attendance_events_for_scan('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    RAISE EXCEPTION 'attendance_events_for_scan was executable by authenticated';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.attendance_events('00000000-0000-0000-0000-0000000000c0');
    RAISE EXCEPTION 'attendance_events was executable by authenticated';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.attendance_status(
      '00000000-0000-0000-0000-0000000000c0',
      '22222222-2222-2222-2222-222222222221'
    );
    RAISE EXCEPTION 'attendance_status was executable by authenticated';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Non-admin: direct table access denied
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  BEGIN
    PERFORM (SELECT count(*) FROM public.attendance_records);
    RAISE EXCEPTION 'authenticated could read attendance_records directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.attendance_records (profile_id, schedule_item_id)
    VALUES ('00000000-0000-0000-0000-0000000000c0', '22222222-2222-2222-2222-222222222221');
    RAISE EXCEPTION 'authenticated could insert attendance_records directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.attendance_audit (profile_id, schedule_item_id, action)
    VALUES ('00000000-0000-0000-0000-0000000000c0', '22222222-2222-2222-2222-222222222221', 'create');
    RAISE EXCEPTION 'authenticated could insert attendance_audit directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- Admin: read RPCs allowed; write RPCs work and enforce duplicates/removal
-- ---------------------------------------------------------------------------
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-0000000000a0', 'role', 'authenticated')::text,
  false
);

DO $$
DECLARE
  v_n bigint;
BEGIN
  SELECT count(*) INTO v_n FROM public.attendance_stats();
  IF v_n < 1 THEN
    RAISE EXCEPTION 'admin attendance_stats returned no rows';
  END IF;

  PERFORM public.participant_attendance_history('00000000-0000-0000-0000-0000000000c0');
  PERFORM public.attendance_audit_history(10);
  PERFORM public.scan_attendance('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');

  IF NOT public.mark_attendance(
       '00000000-0000-0000-0000-0000000000c0',
       '22222222-2222-2222-2222-222222222222'
     ) THEN
    RAISE EXCEPTION 'admin mark_attendance returned false';
  END IF;

  IF public.mark_attendance(
       '00000000-0000-0000-0000-0000000000c0',
       '22222222-2222-2222-2222-222222222222'
     ) THEN
    RAISE EXCEPTION 'duplicate mark_attendance returned true';
  END IF;

  IF NOT public.remove_attendance(
       '00000000-0000-0000-0000-0000000000c0',
       '22222222-2222-2222-2222-222222222222',
       'authorization test'
     ) THEN
    RAISE EXCEPTION 'admin remove_attendance returned false';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- anon: direct table and RPC access denied
-- ---------------------------------------------------------------------------
RESET ROLE;
SET ROLE anon;

DO $$
BEGIN
  BEGIN
    PERFORM (SELECT count(*) FROM public.attendance_records);
    RAISE EXCEPTION 'anon could read attendance_records directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    PERFORM public.attendance_stats();
    RAISE EXCEPTION 'anon could execute attendance_stats';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

RESET ROLE;

-- ---------------------------------------------------------------------------
-- service_role: explicit privileged direct access still works
-- ---------------------------------------------------------------------------
SET ROLE service_role;

DO $$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO public.attendance_records (profile_id, schedule_item_id)
  VALUES ('00000000-0000-0000-0000-0000000000c0', '22222222-2222-2222-2222-222222222222')
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'service_role could not insert attendance_records';
  END IF;

  IF (SELECT count(*) FROM public.attendance_records WHERE id = v_id) <> 1 THEN
    RAISE EXCEPTION 'service_role could not read attendance_records';
  END IF;

  DELETE FROM public.attendance_records WHERE id = v_id;
END $$;

RESET ROLE;

ROLLBACK;