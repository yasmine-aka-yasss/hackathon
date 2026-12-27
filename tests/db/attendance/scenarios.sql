-- Edit + removal scenarios on an isolated test DB.
\set ON_ERROR_STOP on

DO $$
DECLARE
  v_admin constant uuid := '00000000-0000-0000-0000-0000000000a0';
  v_leader constant uuid := '00000000-0000-0000-0000-0000000000b0';
  v_dinner constant uuid := '22222222-2222-2222-2222-222222222221';
  v_audit_delete uuid;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role','authenticated')::text, false);

  -- Ensure the leader has attendance on Dinner 1.
  PERFORM public.record_attendance_token('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', v_dinner);

  -- Edit the dinner (title and time) after attendance exists.
  UPDATE public.schedule_items
     SET title = 'Dinner 1 (updated)',
         starts_at = starts_at + interval '1 hour',
         ends_at = ends_at + interval '1 hour'
   WHERE id = v_dinner;

  IF NOT EXISTS (
    SELECT 1
    FROM public.attendance_records a
    JOIN public.schedule_items s ON s.id = a.schedule_item_id
    WHERE a.profile_id = v_leader AND a.schedule_item_id = v_dinner
      AND s.title = 'Dinner 1 (updated)'
  ) THEN
    RAISE EXCEPTION 'Editing a schedule item must not detach attendance';
  END IF;

  -- Remove the attendance with an explicit reason.
  IF NOT public.remove_attendance(v_leader, v_dinner, 'incorrect scan') THEN
    RAISE EXCEPTION 'Admin removal should succeed';
  END IF;

  IF EXISTS (SELECT 1 FROM public.attendance_records WHERE profile_id=v_leader AND schedule_item_id=v_dinner) THEN
    RAISE EXCEPTION 'Attendance record should be gone after removal';
  END IF;

  SELECT id INTO v_audit_delete
  FROM public.attendance_audit
  WHERE profile_id = v_leader AND schedule_item_id = v_dinner
    AND action = 'delete' AND performed_by = v_admin AND note = 'incorrect scan'
  LIMIT 1;

  IF v_audit_delete IS NULL THEN
    RAISE EXCEPTION 'Missing delete audit row with actor/reason';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.attendance_audit
    WHERE profile_id = v_leader AND schedule_item_id = v_dinner AND action = 'create'
  ) THEN
    RAISE EXCEPTION 'Original create history should be preserved';
  END IF;

  RAISE NOTICE 'EDIT AND REMOVAL SCENARIOS PASSED';
END $$;
