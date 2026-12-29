-- Attendance: close direct table access and enforce function-level authorization.
--
-- attendance_records / attendance_audit are operational data. Clients must not
-- read or write them directly; all application access goes through the SECURITY
-- DEFINER RPCs below, which verify the caller with public.is_admin().
--
-- RLS is enabled with no policies for anon/authenticated, and all direct table
-- privileges are revoked from those roles. service_role is the server-only
-- privileged role and keeps explicit access for server-side maintenance.

-- ---------------------------------------------------------------------------
-- Tables: enable RLS and remove direct client privileges
-- ---------------------------------------------------------------------------
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_audit ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.attendance_records FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.attendance_audit FROM PUBLIC, anon, authenticated;

-- The server-side privileged role remains able to touch these tables. The
-- explicit policies keep this working without relying on Supabase role defaults.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.attendance_records TO service_role;
GRANT ALL ON TABLE public.attendance_audit TO service_role;

DROP POLICY IF EXISTS attendance_records_service_role_all ON public.attendance_records;
CREATE POLICY attendance_records_service_role_all ON public.attendance_records
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS attendance_audit_service_role_all ON public.attendance_audit;
CREATE POLICY attendance_audit_service_role_all ON public.attendance_audit
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- Read RPCs: admin-only (SECURITY DEFINER bypasses RLS, so check in-function)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.attendance_stats()
RETURNS TABLE (
  schedule_item_id uuid,
  event_title text,
  category text,
  starts_at timestamptz,
  attended_count bigint,
  total_members bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT s.id, s.title, s.category, s.starts_at,
         (SELECT count(*) FROM public.attendance_records a WHERE a.schedule_item_id = s.id),
         (SELECT count(*) FROM public.team_members tm
          JOIN public.profiles p ON p.id = tm.profile_id
          WHERE p.role <> 'admin')
  FROM public.schedule_items s
  WHERE s.category IN ('dinner','coffee_break')
  ORDER BY s.starts_at, s.id;
END;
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
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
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
END;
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
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT a.id, a.attendance_record_id, a.profile_id, p.full_name, a.schedule_item_id,
         s.title, a.action, a.performed_by, u.full_name, a.performed_at, a.note
  FROM public.attendance_audit a
  LEFT JOIN public.profiles p ON p.id = a.profile_id
  LEFT JOIN public.schedule_items s ON s.id = a.schedule_item_id
  LEFT JOIN public.profiles u ON u.id = a.performed_by
  ORDER BY a.performed_at DESC
  LIMIT GREATEST(LEAST(COALESCE(p_limit, 100), 500), 1);
END;
$$;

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
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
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
END;
$$;

-- Keep the read RPCs callable by authenticated admins and the server role, but
-- not by PUBLIC/anon; the in-function is_admin() check is the real gate.
REVOKE ALL ON FUNCTION public.attendance_stats() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.participant_attendance_history(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.attendance_audit_history(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.scan_attendance(text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.attendance_stats() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.participant_attendance_history(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.attendance_audit_history(integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.scan_attendance(text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Write RPCs: keep the existing admin checks and explicit ACLs
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.record_attendance_token(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_attendance(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remove_attendance(uuid, uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.record_attendance_token(text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_attendance(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_attendance(uuid, uuid, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Remove unused/leaky probe RPCs. These are not called by the app; revoking
-- execute (rather than dropping) keeps the migration non-destructive.
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.attendance_events_for_scan(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.attendance_events(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.attendance_status(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';