-- CyberTrace Hackathon — RLS policies, sanitized public view, grants & storage

-- ---------------------------------------------------------------------------
-- Sanitized view for non-admins: no topic, objectives, requirements,
-- constraints or grading criteria can ever be read via the anon/authenticated key.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.public_project_settings AS
SELECT
  id,
  event_name,
  club_name,
  topic_published,
  reveal_at,
  deadline_at,
  countdown_target_at,
  event_start_at,
  event_end_at,
  registration_open,
  updated_at
FROM public.event_settings;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_verifications ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_team_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_team_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_admin() OR public.is_team_member_of(team_id));

-- No direct INSERT/UPDATE/DELETE policies: profile creation happens via the
-- auth.users trigger, and team linking via SECURITY DEFINER RPCs.

-- ---------------------------------------------------------------------------
-- teams
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "teams_select_member_or_admin" ON public.teams;
CREATE POLICY "teams_select_member_or_admin" ON public.teams
  FOR SELECT TO authenticated
  USING (public.is_team_member_of(id) OR public.is_admin());

-- Writes only through create_team / regenerate_qr_token RPCs or admin service role.

-- ---------------------------------------------------------------------------
-- team_members
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "team_members_select_same_team_or_admin" ON public.team_members;
CREATE POLICY "team_members_select_same_team_or_admin" ON public.team_members
  FOR SELECT TO authenticated
  USING (public.is_team_member_of(team_id) OR public.is_admin());

-- ---------------------------------------------------------------------------
-- invitations (leader and admins only)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "invitations_select_leader_or_admin" ON public.invitations;
CREATE POLICY "invitations_select_leader_or_admin" ON public.invitations
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.teams t
      WHERE t.id = invitations.team_id AND t.leader_id = (SELECT auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- event_settings — ADMIN ONLY. Non-admins get the sanitized view instead.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "event_settings_admin_all" ON public.event_settings;
CREATE POLICY "event_settings_admin_all" ON public.event_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

REVOKE ALL ON TABLE public.event_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.public_project_settings TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- announcements & schedule_items — public read, admin write
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "announcements_public_read" ON public.announcements;
CREATE POLICY "announcements_public_read" ON public.announcements
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "announcements_admin_write" ON public.announcements;
CREATE POLICY "announcements_admin_write" ON public.announcements
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "schedule_public_read" ON public.schedule_items;
CREATE POLICY "schedule_public_read" ON public.schedule_items
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "schedule_admin_write" ON public.schedule_items;
CREATE POLICY "schedule_admin_write" ON public.schedule_items
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- submissions — own team & admins read, writes only via submit_project RPC
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "submissions_select_own_team_or_admin" ON public.submissions;
CREATE POLICY "submissions_select_own_team_or_admin" ON public.submissions
  FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_team_member_of(team_id));

-- ---------------------------------------------------------------------------
-- ticket_verifications — admin only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "ticket_verifications_admin_all" ON public.ticket_verifications;
CREATE POLICY "ticket_verifications_admin_all" ON public.ticket_verifications
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants: tables need base grants for RLS policies to apply; RPCs to auth users
-- ---------------------------------------------------------------------------
GRANT SELECT ON public.profiles, public.teams, public.team_members,
  public.invitations, public.submissions TO authenticated;
GRANT SELECT ON public.announcements, public.schedule_items TO anon, authenticated;
-- event_settings stays revoked from anon/authenticated: only the admin
-- service-role client and the SECURITY DEFINER server layer read it.
GRANT ALL ON public.announcements, public.schedule_items,
  public.ticket_verifications TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_team(text, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.invite_member(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_project(uuid, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_ticket_token(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_qr_token(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_team_member_of(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Private storage bucket for PowerPoint uploads: presentations/{team_id}/...
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'presentations',
  'presentations',
  false,
  20971520,
  ARRAY[
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint',
    'application/octet-stream'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "presentations_admin_or_leader_select" ON storage.objects;
CREATE POLICY "presentations_admin_or_leader_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'presentations'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.teams t
        WHERE t.id::text = (storage.foldername(name))[1]
          AND (t.leader_id = (SELECT auth.uid()) OR public.is_team_member_of(t.id))
      )
    )
  );

DROP POLICY IF EXISTS "presentations_leader_insert" ON storage.objects;
CREATE POLICY "presentations_leader_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'presentations'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.teams t
        WHERE t.id::text = (storage.foldername(name))[1]
          AND t.leader_id = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "presentations_admin_or_leader_delete" ON storage.objects;
CREATE POLICY "presentations_admin_or_leader_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'presentations'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.teams t
        WHERE t.id::text = (storage.foldername(name))[1]
          AND t.leader_id = (SELECT auth.uid())
      )
    )
  );
