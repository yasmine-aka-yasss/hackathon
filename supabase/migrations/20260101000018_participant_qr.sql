-- ===========================================================================
-- Individual participant QR credentials
-- ===========================================================================
-- teams.qr_token is a team-level verification secret shared by every member.
-- It cannot identify which participant presented it, so it is not reused here.
-- This migration adds one credential row per participant. Only profile_id is
-- stored (plus the random token and lifecycle metadata); no duplicate names or
-- emails are copied.
--
-- Access model:
--   * anon/authenticated have no direct table privileges and no table policies.
--   * Participants access only their own credential through
--     get_my_participant_qr() / regenerate_my_participant_qr(), which are
--     scoped to auth.uid().
--   * Admin-only RPCs perform token management/resolution and check is_admin().
--   * service_role keeps explicit server-side table access for maintenance.

-- ---------------------------------------------------------------------------
-- Credential table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.participant_qr_codes (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE CHECK (token ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_reason text,
  revoked_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT participant_qr_revoked_state CHECK (
    (status = 'active' AND revoked_at IS NULL)
    OR (status = 'revoked' AND revoked_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS participant_qr_codes_status_idx
  ON public.participant_qr_codes (status);

DROP TRIGGER IF EXISTS trg_touch_participant_qr_codes ON public.participant_qr_codes;
CREATE TRIGGER trg_touch_participant_qr_codes
  BEFORE UPDATE ON public.participant_qr_codes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Lifecycle helpers and triggers
-- ---------------------------------------------------------------------------

-- Insert a credential if missing; if the profile rejoins a team, rotate a
-- revoked credential and reactivate it. Used by the team_members trigger.
CREATE OR REPLACE FUNCTION public.participant_qr_ensure(p_profile_id uuid)
RETURNS public.participant_qr_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cred public.participant_qr_codes%ROWTYPE;
BEGIN
  IF p_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile is required' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  INSERT INTO public.participant_qr_codes (profile_id, token, status)
  VALUES (p_profile_id, public.secure_random_token(), 'active')
  ON CONFLICT (profile_id) DO NOTHING;

  SELECT * INTO v_cred
  FROM public.participant_qr_codes
  WHERE profile_id = p_profile_id;

  IF v_cred.status = 'active' THEN
    RETURN v_cred;
  END IF;

  UPDATE public.participant_qr_codes
  SET token = public.secure_random_token(),
      status = 'active',
      revoked_at = NULL,
      revoked_reason = NULL,
      revoked_by = NULL,
      updated_at = now()
  WHERE profile_id = p_profile_id
  RETURNING * INTO v_cred;

  RETURN v_cred;
END;
$$;

CREATE OR REPLACE FUNCTION public.participant_qr_on_member_added()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.participant_qr_ensure(NEW.profile_id);
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.participant_qr_on_member_removed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.participant_qr_codes
  SET token = public.secure_random_token(),
      status = 'revoked',
      revoked_at = now(),
      revoked_reason = 'team_member_removed',
      revoked_by = NULL
  WHERE profile_id = OLD.profile_id
    AND status = 'active';
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.participant_qr_on_team_disqualified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.participant_qr_codes c
  SET token = public.secure_random_token(),
      status = 'revoked',
      revoked_at = now(),
      revoked_reason = 'team_disqualified',
      revoked_by = NULL
  WHERE c.status = 'active'
    AND c.profile_id IN (
      SELECT tm.profile_id
      FROM public.team_members tm
      WHERE tm.team_id = NEW.id
    );
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_participant_qr_member_added ON public.team_members;
CREATE TRIGGER trg_participant_qr_member_added
  AFTER INSERT ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.participant_qr_on_member_added();

DROP TRIGGER IF EXISTS trg_participant_qr_member_removed ON public.team_members;
CREATE TRIGGER trg_participant_qr_member_removed
  AFTER DELETE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.participant_qr_on_member_removed();

DROP TRIGGER IF EXISTS trg_participant_qr_team_disqualified ON public.teams;
CREATE TRIGGER trg_participant_qr_team_disqualified
  AFTER UPDATE OF status ON public.teams
  FOR EACH ROW
  WHEN (NEW.status = 'disqualified' AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.participant_qr_on_team_disqualified();

-- ---------------------------------------------------------------------------
-- Participant-scoped read/regeneration (no profile_id argument: auth.uid only)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_participant_qr()
RETURNS TABLE (
  out_profile_id uuid,
  out_full_name text,
  out_team_id uuid,
  out_team_name text,
  out_team_code text,
  out_team_status text,
  out_credential_id uuid,
  out_token text,
  out_created_at timestamptz,
  out_updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_profile public.profiles%ROWTYPE;
  v_cred public.participant_qr_codes%ROWTYPE;
  v_team public.teams%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT t.* INTO v_team
  FROM public.team_members tm
  JOIN public.teams t ON t.id = tm.team_id
  WHERE tm.profile_id = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No team membership' USING ERRCODE = 'no_data_found';
  END IF;

  IF v_team.status = 'disqualified' THEN
    RAISE EXCEPTION 'Team is disqualified' USING ERRCODE = 'check_violation';
  END IF;

  -- Backfill a missing credential for an existing member. A revoked credential
  -- is not silently reactivated here; only an admin can restore it.
  INSERT INTO public.participant_qr_codes (profile_id, token, status)
  VALUES (v_uid, public.secure_random_token(), 'active')
  ON CONFLICT (profile_id) DO NOTHING;

  SELECT * INTO v_cred
  FROM public.participant_qr_codes
  WHERE profile_id = v_uid AND status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active participant QR' USING ERRCODE = 'no_data_found';
  END IF;

  RETURN QUERY
  SELECT v_uid,
         v_profile.full_name,
         v_team.id,
         v_team.name,
         v_team.team_code,
         v_team.status,
         v_cred.profile_id,
         v_cred.token,
         v_cred.created_at,
         v_cred.updated_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.regenerate_my_participant_qr()
RETURNS TABLE (
  out_profile_id uuid,
  out_full_name text,
  out_team_id uuid,
  out_team_name text,
  out_team_code text,
  out_team_status text,
  out_credential_id uuid,
  out_token text,
  out_created_at timestamptz,
  out_updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_profile public.profiles%ROWTYPE;
  v_cred public.participant_qr_codes%ROWTYPE;
  v_team public.teams%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT t.* INTO v_team
  FROM public.team_members tm
  JOIN public.teams t ON t.id = tm.team_id
  WHERE tm.profile_id = v_uid
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No team membership' USING ERRCODE = 'no_data_found';
  END IF;

  IF v_team.status = 'disqualified' THEN
    RAISE EXCEPTION 'Team is disqualified' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_cred FROM public.participant_qr_codes WHERE profile_id = v_uid;
  IF FOUND AND v_cred.status = 'revoked' THEN
    RAISE EXCEPTION 'Contact an administrator to regenerate a revoked QR'
      USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.participant_qr_codes (profile_id, token, status)
  VALUES (v_uid, public.secure_random_token(), 'active')
  ON CONFLICT (profile_id) DO UPDATE
  SET token = EXCLUDED.token,
      status = 'active',
      revoked_at = NULL,
      revoked_reason = NULL,
      revoked_by = NULL,
      updated_at = now()
  RETURNING * INTO v_cred;

  RETURN QUERY
  SELECT v_uid,
         v_profile.full_name,
         v_team.id,
         v_team.name,
         v_team.team_code,
         v_team.status,
         v_cred.profile_id,
         v_cred.token,
         v_cred.created_at,
         v_cred.updated_at;
END;
$$;

-- ---------------------------------------------------------------------------
-- Admin-only management and token resolution
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_revoke_participant_qr(
  p_profile_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_updated integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_profile_id IS NULL THEN
    RAISE EXCEPTION 'Participant is required' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  UPDATE public.participant_qr_codes
  SET token = public.secure_random_token(),
      status = 'revoked',
      revoked_at = now(),
      revoked_reason = left(coalesce(nullif(btrim(p_reason), ''), 'admin_revoke'), 500),
      revoked_by = (SELECT auth.uid())
  WHERE profile_id = p_profile_id
    AND status = 'active';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_regenerate_participant_qr(p_profile_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_team public.teams%ROWTYPE;
  v_cred public.participant_qr_codes%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_profile_id IS NULL THEN
    RAISE EXCEPTION 'Participant is required' USING ERRCODE = 'invalid_parameter_value';
  END IF;

  SELECT t.* INTO v_team
  FROM public.team_members tm
  JOIN public.teams t ON t.id = tm.team_id
  WHERE tm.profile_id = p_profile_id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Participant is not a team member' USING ERRCODE = 'no_data_found';
  END IF;

  IF v_team.status = 'disqualified' THEN
    RAISE EXCEPTION 'Team is disqualified' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.participant_qr_codes (profile_id, token, status)
  VALUES (p_profile_id, public.secure_random_token(), 'active')
  ON CONFLICT (profile_id) DO UPDATE
  SET token = EXCLUDED.token,
      status = 'active',
      revoked_at = NULL,
      revoked_reason = NULL,
      revoked_by = NULL,
      updated_at = now()
  RETURNING * INTO v_cred;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_participant_qr(p_token text)
RETURNS TABLE (
  profile_id uuid,
  full_name text,
  is_leader boolean,
  team_id uuid,
  team_name text,
  team_code text,
  team_status text,
  credential_id uuid
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cred public.participant_qr_codes%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_team public.teams%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_cred
  FROM public.participant_qr_codes
  WHERE token = btrim(COALESCE(p_token, ''))
    AND status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or revoked participant QR token'
      USING ERRCODE = 'no_data_found';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_cred.profile_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or revoked participant QR token'
      USING ERRCODE = 'no_data_found';
  END IF;

  SELECT t.* INTO v_team
  FROM public.team_members tm
  JOIN public.teams t ON t.id = tm.team_id
  WHERE tm.profile_id = v_cred.profile_id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or revoked participant QR token'
      USING ERRCODE = 'no_data_found';
  END IF;

  IF v_team.status = 'disqualified' THEN
    RAISE EXCEPTION 'Team is disqualified' USING ERRCODE = 'check_violation';
  END IF;

  RETURN QUERY
  SELECT v_cred.profile_id,
         v_profile.full_name,
         v_cred.profile_id = v_team.leader_id,
         v_team.id,
         v_team.name,
         v_team.team_code,
         v_team.status,
         v_cred.profile_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- RLS, privileges, and function ACLs
-- ---------------------------------------------------------------------------
ALTER TABLE public.participant_qr_codes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.participant_qr_codes FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.participant_qr_codes TO service_role;

DROP POLICY IF EXISTS participant_qr_codes_service_role_all ON public.participant_qr_codes;
CREATE POLICY participant_qr_codes_service_role_all ON public.participant_qr_codes
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Internal helpers/triggers are not client-callable.
REVOKE ALL ON FUNCTION public.participant_qr_ensure(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.participant_qr_on_member_added() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.participant_qr_on_member_removed() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.participant_qr_on_team_disqualified() FROM PUBLIC, anon, authenticated, service_role;

-- Participant self-service RPCs: scoped to auth.uid(), executable by the
-- authenticated role only (the function body enforces the membership checks).
REVOKE ALL ON FUNCTION public.get_my_participant_qr() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_participant_qr() TO authenticated;

REVOKE ALL ON FUNCTION public.regenerate_my_participant_qr() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.regenerate_my_participant_qr() TO authenticated;

-- Admin-only RPCs: in-function is_admin() is the authorization gate, consistent
-- with Phase 1. The future scanner must use an admin user session/JWT.
REVOKE ALL ON FUNCTION public.admin_revoke_participant_qr(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_revoke_participant_qr(uuid, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_regenerate_participant_qr(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_regenerate_participant_qr(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.resolve_participant_qr(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_participant_qr(text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Backfill existing team members (leaders included)
-- ---------------------------------------------------------------------------
INSERT INTO public.participant_qr_codes (profile_id, token, status)
SELECT tm.profile_id, public.secure_random_token(), 'active'
FROM public.team_members tm
ON CONFLICT (profile_id) DO NOTHING;

NOTIFY pgrst, 'reload schema';