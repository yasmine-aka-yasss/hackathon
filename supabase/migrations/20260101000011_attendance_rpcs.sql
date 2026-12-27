-- Step 2: Attendance backend operations (authorization + audit)
CREATE OR REPLACE FUNCTION public.attendance_events_for_scan(p_token text)
RETURNS TABLE (
  profile_id uuid,
  full_name text,
  team_name text,
  qr_token text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.full_name, t.name, t.qr_token
  FROM public.profiles p
  JOIN public.team_members tm ON tm.profile_id = p.id
  JOIN public.teams t ON t.id = tm.team_id
  WHERE t.qr_token = p_token
    AND p.role = 'member';
$$;

CREATE OR REPLACE FUNCTION public.attendance_events(p_profile_id uuid)
RETURNS TABLE (schedule_item_id uuid, title text, category text, starts_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.title, s.category, s.starts_at
  FROM public.schedule_items s
  WHERE s.category IN ('dinner','coffee_break')
  ORDER BY s.starts_at, s.id;
$$;

CREATE OR REPLACE FUNCTION public.attendance_status(p_profile_id uuid, p_event_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.attendance_records
    WHERE profile_id = p_profile_id AND schedule_item_id = p_event_id
  );
$$;

CREATE OR REPLACE FUNCTION public.mark_attendance(
  p_profile_id uuid,
  p_schedule_item_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ok boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.schedule_items s WHERE s.id = p_schedule_item_id AND s.category IN ('dinner','coffee_break')) THEN
    RAISE EXCEPTION 'Invalid schedule event' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_profile_id AND p.role = 'member') THEN
    RAISE EXCEPTION 'Invalid participant' USING ERRCODE = 'no_data_found';
  END IF;

  INSERT INTO public.attendance_records (profile_id, schedule_item_id)
  VALUES (p_profile_id, p_schedule_item_id)
  ON CONFLICT (profile_id, schedule_item_id) DO NOTHING;

  SELECT EXISTS (
    SELECT 1 FROM public.attendance_records
    WHERE profile_id = p_profile_id AND schedule_item_id = p_schedule_item_id
  ) INTO v_ok;

  INSERT INTO public.attendance_audit (profile_id, schedule_item_id, action, performed_by)
  VALUES (p_profile_id, p_schedule_item_id, 'create', auth.uid())
  ON CONFLICT DO NOTHING;

  RETURN v_ok;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_attendance(p_profile_id uuid, p_schedule_item_id uuid, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  DELETE FROM public.attendance_records
  WHERE profile_id = p_profile_id AND schedule_item_id = p_schedule_item_id
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO public.attendance_audit (attendance_record_id, profile_id, schedule_item_id, action, performed_by, note)
  VALUES (v_id, p_profile_id, p_schedule_item_id, 'delete', auth.uid(), p_note);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.attendance_events_for_scan(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.attendance_events(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.attendance_status(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_attendance(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remove_attendance(uuid, uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.attendance_events_for_scan(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.attendance_events(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.attendance_status(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_attendance(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_attendance(uuid, uuid, text) TO authenticated;
