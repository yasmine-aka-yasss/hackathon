-- Attendance integration assertions (isolated test DB)
\set ON_ERROR_STOP on

DO $$
DECLARE
  v_admin constant uuid := '00000000-0000-0000-0000-0000000000a0';
  v_member constant uuid := '00000000-0000-0000-0000-0000000000c0';
  v_leader constant uuid := '00000000-0000-0000-0000-0000000000b0';
  v_dinner constant uuid := '22222222-2222-2222-2222-222222222221';
  v_coffee constant uuid := '22222222-2222-2222-2222-222222222222';
  v_bad integer;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role','authenticated')::text, false);

  -- Duplicate prevention: first succeeds, second returns false.
  IF NOT public.record_attendance_token('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', v_dinner) THEN
    RAISE EXCEPTION 'First admin attendance should succeed';
  END IF;
  IF public.record_attendance_token('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', v_dinner) THEN
    RAISE EXCEPTION 'Duplicate scan should return false';
  END IF;
  IF (SELECT count(*) FROM public.attendance_records WHERE profile_id=v_leader AND schedule_item_id=v_dinner) <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one attendance record';
  END IF;
  IF (SELECT count(*) FROM public.attendance_audit WHERE profile_id=v_leader AND schedule_item_id=v_dinner AND action='create') <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one create audit row';
  END IF;

  -- Non-admin cannot record.
  BEGIN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member, 'role','authenticated')::text, false);
    PERFORM public.record_attendance_token('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', v_coffee);
    RAISE EXCEPTION 'Non-admin should be rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Non-admin cannot remove (re-assert member claims).
  BEGIN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member, 'role','authenticated')::text, false);
    PERFORM public.remove_attendance(v_member, v_dinner, 'x');
    RAISE EXCEPTION 'Non-admin removal should be rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Invalid QR token rejected.
  BEGIN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role','authenticated')::text, false);
    PERFORM public.record_attendance_token('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', v_coffee);
    RAISE EXCEPTION 'Invalid QR token should be rejected';
  EXCEPTION WHEN no_data_found THEN
    NULL;
  END;

  -- Schedule deletion cascades attendance.
  INSERT INTO public.schedule_items (id, title, category, starts_at, ends_at)
  VALUES ('22222222-2222-2222-2222-222222222225','Temp Dinner','dinner', now() + interval '5 days', now() + interval '5 days 1 hour');
  INSERT INTO public.attendance_records (profile_id, schedule_item_id) VALUES (v_member,'22222222-2222-2222-2222-222222222225');
  DELETE FROM public.schedule_items WHERE id='22222222-2222-2222-2222-222222222225';
  IF (SELECT count(*) FROM public.attendance_records WHERE schedule_item_id='22222222-2222-2222-2222-222222222225') <> 0 THEN
    RAISE EXCEPTION 'Schedule deletion should cascade attendance';
  END IF;

  -- scan_attendance resolves the team leader and lists scheduled meals.
  IF (SELECT count(*) FROM public.scan_attendance('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')) = 0 THEN
    RAISE EXCEPTION 'scan_attendance returned no rows for a valid QR token';
  END IF;
  IF (SELECT count(*) FROM public.scan_attendance('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')) <> 0 THEN
    RAISE EXCEPTION 'scan_attendance returned rows for an invalid QR token';
  END IF;

  -- Statistics denominator excludes invited/deleted; includes leader+members = 3.
  SELECT count(*) INTO v_bad FROM public.attendance_stats()
  WHERE schedule_item_id=v_dinner AND total_members = 3 AND attended_count = 1;
  IF v_bad = 0 THEN
    RAISE EXCEPTION 'Expected dinner stats total_members=3 attended_count=1';
  END IF;
  SELECT count(*) INTO v_bad FROM public.attendance_stats() WHERE schedule_item_id='22222222-2222-2222-2222-222222222224';
  IF v_bad <> 0 THEN
    RAISE EXCEPTION 'activity events should not appear in attendance stats';
  END IF;

  RAISE NOTICE 'ALL INTEGRATION ASSERTIONS PASSED';
END $$;
