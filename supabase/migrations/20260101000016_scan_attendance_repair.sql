-- Repair: ensure scan_attendance exists with the intended signature and that
-- token-based recording resolves the same participant (the team leader) as the
-- scan. Idempotent; also refreshes the PostgREST schema cache.
CREATE OR REPLACE FUNCTION public.scan_attendance(p_token text)
RETURNS TABLE (
  profile_id uuid,
  full_name text,
  team_name text,
  schedule_item_id uuid,
  event_title text,
  category text,
  starts_at timestamptz,
  attended boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.full_name, t.name, s.id, s.title, s.category, s.starts_at,
         EXISTS (
           SELECT 1 FROM public.attendance_records a
           WHERE a.profile_id = p.id AND a.schedule_item_id = s.id
         )
  FROM public.teams t
  JOIN public.profiles p ON p.id = t.leader_id
  JOIN public.schedule_items s ON s.category IN ('dinner','coffee_break')
  WHERE t.qr_token = p_token
    AND p.role IN ('leader','member')
  ORDER BY s.starts_at, s.id;
$$;

CREATE OR REPLACE FUNCTION public.record_attendance_token(p_token text, p_schedule_item_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile uuid;
  v_inserted uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  SELECT t.leader_id INTO v_profile
  FROM public.teams t
  WHERE t.qr_token = p_token;
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Invalid QR token' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.schedule_items s WHERE s.id = p_schedule_item_id AND s.category IN ('dinner','coffee_break')) THEN
    RAISE EXCEPTION 'Invalid schedule event' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.attendance_records (profile_id, schedule_item_id)
  VALUES (v_profile, p_schedule_item_id)
  ON CONFLICT (profile_id, schedule_item_id) DO NOTHING
  RETURNING id INTO v_inserted;

  IF v_inserted IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO public.attendance_audit (profile_id, schedule_item_id, action, performed_by)
  VALUES (v_profile, p_schedule_item_id, 'create', auth.uid());

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.scan_attendance(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.record_attendance_token(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.scan_attendance(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_attendance_token(text, uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
