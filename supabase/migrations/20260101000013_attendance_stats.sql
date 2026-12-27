-- Step 4: Attendance statistics & reporting RPCs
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
         (SELECT count(*) FROM public.team_members tm)
  FROM public.schedule_items s
  WHERE s.category IN ('dinner','coffee_break')
  ORDER BY s.starts_at, s.id;
$$;

CREATE OR REPLACE FUNCTION public.participant_attendance_history(p_profile_id uuid)
RETURNS TABLE (
  schedule_item_id uuid,
  event_title text,
  category text,
  starts_at timestamptz,
  attended boolean,
  recorded_by uuid,
  recorded_by_name text,
  recorded_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.title, s.category, s.starts_at,
         EXISTS (
           SELECT 1 FROM public.attendance_records a
           WHERE a.profile_id = p_profile_id AND a.schedule_item_id = s.id
         ),
         a.recorded_by,
         p.full_name,
         a.recorded_at
  FROM public.schedule_items s
  LEFT JOIN public.attendance_records a
    ON a.schedule_item_id = s.id AND a.profile_id = p_profile_id
  LEFT JOIN public.profiles p ON p.id = a.recorded_by
  WHERE s.category IN ('dinner','coffee_break')
  ORDER BY s.starts_at, s.id;
$$;

CREATE OR REPLACE FUNCTION public.attendance_audit_history(p_limit integer DEFAULT 100)
RETURNS TABLE (
  id uuid,
  attendance_record_id uuid,
  profile_id uuid,
  profile_name text,
  schedule_item_id uuid,
  event_title text,
  action text,
  performed_by uuid,
  performed_by_name text,
  performed_at timestamptz,
  note text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT a.id, a.attendance_record_id, a.profile_id, p.full_name, a.schedule_item_id,
         s.title, a.action, a.performed_by, u.full_name, a.performed_at, a.note
  FROM public.attendance_audit a
  LEFT JOIN public.profiles p ON p.id = a.profile_id
  LEFT JOIN public.schedule_items s ON s.id = a.schedule_item_id
  LEFT JOIN public.profiles u ON u.id = a.performed_by
  ORDER BY a.performed_at DESC
  LIMIT GREATEST(LEAST(p_limit, 500), 1);
$$;

REVOKE ALL ON FUNCTION public.attendance_stats() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.participant_attendance_history(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.attendance_audit_history(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.participant_attendance_history(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.attendance_audit_history(integer) TO authenticated;
