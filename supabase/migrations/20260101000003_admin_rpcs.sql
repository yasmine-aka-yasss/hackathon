-- CyberTrace Hackathon — admin-only team & member management RPCs

CREATE OR REPLACE FUNCTION public.admin_add_member(p_team_id uuid, p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(btrim(p_email));
  v_existing public.profiles%ROWTYPE;
  v_count integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Invalid email address' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.teams WHERE id = p_team_id) THEN
    RAISE EXCEPTION 'Team not found' USING ERRCODE = 'no_data_found';
  END IF;

  SELECT count(*) INTO v_count FROM public.team_members WHERE team_id = p_team_id;
  IF v_count >= 5 THEN
    RAISE EXCEPTION 'Team size cannot exceed 5 members' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_existing FROM public.profiles WHERE email = v_email;
  IF FOUND AND (v_existing.team_id IS NOT NULL OR v_existing.role = 'admin') THEN
    RAISE EXCEPTION '% already belongs to a team', v_email USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.invitations (team_id, email, token, invited_by)
  VALUES (p_team_id, v_email, public.secure_random_token(), (SELECT auth.uid()));

  IF v_existing.id IS NOT NULL THEN
    UPDATE public.profiles SET team_id = p_team_id, role = 'member', updated_at = now()
    WHERE id = v_existing.id;
    INSERT INTO public.team_members (team_id, profile_id) VALUES (p_team_id, v_existing.id);
    UPDATE public.invitations
    SET status = 'accepted', accepted_by = v_existing.id, accepted_at = now()
    WHERE team_id = p_team_id AND email = v_email AND status = 'pending';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_remove_member(p_team_id uuid, p_profile_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_team public.teams%ROWTYPE;
  v_count integer;
  v_email text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team not found' USING ERRCODE = 'no_data_found';
  END IF;
  IF p_profile_id = v_team.leader_id THEN
    RAISE EXCEPTION 'The leader cannot be removed; delete the team instead' USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO v_count FROM public.team_members WHERE team_id = p_team_id;
  IF v_count <= 2 THEN
    RAISE EXCEPTION 'Team size must be at least 2 members' USING ERRCODE = 'check_violation';
  END IF;

  SELECT email INTO v_email FROM public.profiles WHERE id = p_profile_id;
  DELETE FROM public.team_members WHERE team_id = p_team_id AND profile_id = p_profile_id;
  UPDATE public.profiles SET team_id = NULL, role = 'member', updated_at = now()
  WHERE id = p_profile_id AND team_id = p_team_id;
  UPDATE public.invitations SET status = 'revoked'
  WHERE team_id = p_team_id AND email = v_email AND status = 'pending';
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_team(p_team_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_team public.teams%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team not found' USING ERRCODE = 'no_data_found';
  END IF;

  -- Leader must stop being 'leader' before team_id becomes NULL (leader_has_team constraint).
  UPDATE public.profiles SET role = 'member', team_id = NULL, updated_at = now()
  WHERE team_id = p_team_id;
  DELETE FROM public.teams WHERE id = p_team_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_add_member(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_remove_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_team(uuid) TO authenticated;
