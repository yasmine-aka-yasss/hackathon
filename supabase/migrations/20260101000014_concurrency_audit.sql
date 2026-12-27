-- Step 4 audit: concurrency-safe attendance writes and audit integrity
-- Prevent duplicate create-audit rows (one per actual attendance insert).
CREATE UNIQUE INDEX IF NOT EXISTS attendance_audit_create_uq
  ON public.attendance_audit (profile_id, schedule_item_id)
  WHERE action = 'create';

-- Replace RPCs so the audit row is written only when a new record is inserted,
-- and duplicates return a predictable result.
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
  SELECT tm.profile_id INTO v_profile
  FROM public.teams t
  JOIN public.team_members tm ON tm.team_id = t.id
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

CREATE OR REPLACE FUNCTION public.attendance_stats()
RETURNS TABLE (
  schedule_item_id uuid,
  event_title text,
  category text,
  starts_at timestamptz,
  attended_count bigint,
  total_members bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.title, s.category, s.starts_at,
         (SELECT count(*) FROM public.attendance_records a WHERE a.schedule_item_id = s.id),
         (SELECT count(*) FROM public.team_members tm
          JOIN public.profiles p ON p.id = tm.profile_id
          WHERE p.role <> 'admin')
  FROM public.schedule_items s
  WHERE s.category IN ('dinner','coffee_break')
  ORDER BY s.starts_at, s.id;
$$;

CREATE OR REPLACE FUNCTION public.mark_attendance(p_profile_id uuid, p_schedule_item_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inserted uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.schedule_items s WHERE s.id = p_schedule_item_id AND s.category IN ('dinner','coffee_break')) THEN
    RAISE EXCEPTION 'Invalid schedule event' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_profile_id AND p.role = 'member') THEN
    RAISE EXCEPTION 'Invalid participant' USING ERRCODE = 'no_data_found';
  END IF;

  INSERT INTO public.attendance_records (profile_id, schedule_item_id)
  VALUES (p_profile_id, p_schedule_item_id)
  ON CONFLICT (profile_id, schedule_item_id) DO NOTHING
  RETURNING id INTO v_inserted;

  IF v_inserted IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO public.attendance_audit (profile_id, schedule_item_id, action, performed_by)
  VALUES (p_profile_id, p_schedule_item_id, 'create', auth.uid());

  RETURN true;
END;
$$;
