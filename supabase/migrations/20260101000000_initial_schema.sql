-- CyberTrace Hackathon — core schema, constraints, triggers and RPCs
-- Run with: supabase db push  (or paste into Supabase SQL Editor)

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ---------------------------------------------------------------------------
-- Helper: cryptographically random 64-char hex token (32 random bytes)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.secure_random_token()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
  v_schema text;
  v_token text;
BEGIN
  SELECT n.nspname INTO v_schema
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE p.proname = 'gen_random_bytes'
  ORDER BY (n.nspname = 'extensions') DESC, n.nspname
  LIMIT 1;

  IF v_schema IS NULL THEN
    RAISE EXCEPTION 'pgcrypto.gen_random_bytes is required';
  END IF;

  EXECUTE format('SELECT encode(%I.gen_random_bytes(32), ''hex'')', v_schema) INTO v_token;
  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.short_code()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
  v_schema text;
  v_hex text;
BEGIN
  SELECT n.nspname INTO v_schema
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE p.proname = 'gen_random_bytes'
  ORDER BY (n.nspname = 'extensions') DESC, n.nspname
  LIMIT 1;

  EXECUTE format('SELECT encode(%I.gen_random_bytes(4), ''hex'')', v_schema) INTO v_hex;
  RETURN 'CT-' || to_char(now() AT TIME ZONE 'Africa/Tunis', 'YYYY') || '-' || upper(v_hex);
END;
$$;


-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 2 AND 60),
  team_code text NOT NULL UNIQUE,
  qr_token text NOT NULL UNIQUE CHECK (qr_token ~ '^[a-f0-9]{64}$'),
  leader_id uuid NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered', 'verified', 'disqualified')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 100),
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'leader', 'member')),
  team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_has_no_team CHECK (role <> 'admin' OR team_id IS NULL),
  CONSTRAINT leader_has_team CHECK (role <> 'leader' OR team_id IS NOT NULL)
);
-- ---------------------------------------------------------------------------
-- Role helpers (SECURITY DEFINER avoids RLS recursion)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_team_member_of(p_team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND team_id = p_team_id
  );
$$;
-- Add FK from teams.leader_id -> profiles.id (circular reference resolved here)
ALTER TABLE public.teams
  DROP CONSTRAINT IF EXISTS teams_leader_id_fkey;
ALTER TABLE public.teams
  ADD CONSTRAINT teams_leader_id_fkey
  FOREIGN KEY (leader_id) REFERENCES public.profiles(id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS public.team_members (
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, profile_id)
);

CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(btrim(email))),
  token text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  accepted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  accepted_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS invitations_one_pending_per_email
  ON public.invitations (team_id, email) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS public.event_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  event_name text NOT NULL DEFAULT 'Hackathon',
  club_name text NOT NULL DEFAULT 'CyberTrace',
  topic_published boolean NOT NULL DEFAULT false,
  topic_title text,
  topic_overview text,
  objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  constraints jsonb NOT NULL DEFAULT '[]'::jsonb,
  grading_criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
  reveal_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  deadline_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  countdown_target_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  event_start_at timestamptz,
  event_end_at timestamptz,
  registration_open boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deadline_after_reveal CHECK (deadline_at > reveal_at)
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  body text NOT NULL,
  pinned boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schedule_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'activity'
    CHECK (category IN ('activity', 'workshop', 'break', 'ceremony', 'other')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  location text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_time_range CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL UNIQUE REFERENCES public.teams(id) ON DELETE CASCADE,
  presentation_type text NOT NULL
    CHECK (presentation_type IN ('canva', 'google_slides', 'powerpoint')),
  presentation_url text,
  presentation_storage_path text,
  presentation_file_name text,
  repository_url text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT presentation_source_required CHECK (
    (presentation_type = 'powerpoint' AND presentation_storage_path IS NOT NULL)
    OR (presentation_type IN ('canva', 'google_slides') AND presentation_url IS NOT NULL)
  ),
  CONSTRAINT github_repo_required CHECK (repository_url ~* '^https?://(www\.)?github\.com/[^/]+/[^/?#]+')
);
CREATE INDEX IF NOT EXISTS submissions_team_idx ON public.submissions (team_id);

CREATE TABLE IF NOT EXISTS public.ticket_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  verified_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  method text NOT NULL DEFAULT 'qr' CHECK (method IN ('qr', 'manual')),
  verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ticket_verifications_team_idx ON public.ticket_verifications (team_id);

-- ---------------------------------------------------------------------------
-- Triggers: new auth user -> profile + auto-accept leader invitation
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(btrim(COALESCE(new.email, '')));
  v_name text;
  v_inv public.invitations%ROWTYPE;
  v_count integer;
BEGIN
  IF v_email = '' THEN
    RETURN new;
  END IF;

  v_name := COALESCE(NULLIF(btrim(new.raw_user_meta_data->>'full_name'), ''), split_part(v_email, '@', 1));
  IF char_length(v_name) < 2 THEN
    v_name := 'CyberTrace Member';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (new.id, v_email, v_name, 'member')
  ON CONFLICT (id) DO NOTHING;

  -- Members cannot self-register: they are linked only via a leader's invitation.
  SELECT * INTO v_inv
  FROM public.invitations
  WHERE lower(email) = v_email AND status = 'pending' AND expires_at > now()
  ORDER BY created_at ASC
  LIMIT 1;

  IF FOUND THEN
    SELECT count(*) INTO v_count FROM public.team_members WHERE team_id = v_inv.team_id;
    IF v_count < 5 THEN
      UPDATE public.profiles SET team_id = v_inv.team_id, role = 'member', updated_at = now()
      WHERE id = new.id AND team_id IS NULL;

      INSERT INTO public.team_members (team_id, profile_id)
      VALUES (v_inv.team_id, new.id)
      ON CONFLICT DO NOTHING;

      UPDATE public.invitations
      SET status = 'accepted', accepted_by = new.id, accepted_at = now()
      WHERE id = v_inv.id;
    END IF;
  END IF;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Triggers: team size cap (max 5), submission deadline & server-time checks
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_team_size_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.team_members WHERE team_id = NEW.team_id;
  IF v_count >= 5 THEN
    RAISE EXCEPTION 'Team size cannot exceed 5 members' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_team_size_cap ON public.team_members;
CREATE TRIGGER trg_enforce_team_size_cap
  BEFORE INSERT OR UPDATE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_team_size_cap();

CREATE OR REPLACE FUNCTION public.enforce_submission_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_settings public.event_settings%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_member_count integer;
BEGIN
  SELECT * INTO v_settings FROM public.event_settings WHERE id = 1;
  SELECT * INTO v_team FROM public.teams WHERE id = NEW.team_id;

  IF v_settings.id IS NULL THEN
    RAISE EXCEPTION 'Event settings are not configured' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_team IS NULL THEN
    RAISE EXCEPTION 'Team not found' USING ERRCODE = 'foreign_key_violation';
  END IF;

  IF (SELECT auth.uid()) IS DISTINCT FROM v_team.leader_id THEN
    RAISE EXCEPTION 'Only the team leader can submit the project' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT count(*) INTO v_member_count FROM public.team_members WHERE team_id = NEW.team_id;
  IF v_member_count < 2 OR v_member_count > 5 THEN
    RAISE EXCEPTION 'Team must have between 2 and 5 members to submit' USING ERRCODE = 'check_violation';
  END IF;

  IF NOT v_settings.topic_published OR now() < v_settings.reveal_at THEN
    RAISE EXCEPTION 'The project topic has not been revealed yet' USING ERRCODE = 'check_violation';
  END IF;

  -- Server/DB clock only; client time is never trusted.
  IF now() >= v_settings.deadline_at THEN
    RAISE EXCEPTION 'Submission deadline has passed' USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.submitted_at := now();
  ELSE
    NEW.submitted_at := OLD.submitted_at;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_submission_rules ON public.submissions;
CREATE TRIGGER trg_enforce_submission_rules
  BEFORE INSERT OR UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_submission_rules();

-- ---------------------------------------------------------------------------
-- RPC: create team (leader only, one per user, 2-5 members, random QR token)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_team(
  p_name text,
  p_member_emails text[]
)
RETURNS public.teams
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_profile public.profiles%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_emails text[] := ARRAY[]::text[];
  v_email text;
  v_existing public.profiles%ROWTYPE;
  v_total integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_profile.role = 'admin' THEN
    RAISE EXCEPTION 'Admins cannot create teams' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_profile.team_id IS NOT NULL OR EXISTS (SELECT 1 FROM public.teams WHERE leader_id = v_uid) THEN
    RAISE EXCEPTION 'You already belong to a team' USING ERRCODE = 'check_violation';
  END IF;

  -- Normalise, deduplicate and validate invited emails
  FOREACH v_email IN ARRAY COALESCE(p_member_emails, ARRAY[]::text[]) LOOP
    v_email := lower(btrim(v_email));
    IF v_email = '' OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
      RAISE EXCEPTION 'Invalid member email: %', v_email USING ERRCODE = 'check_violation';
    END IF;
    IF v_email = v_profile.email THEN
      RAISE EXCEPTION 'The leader is already a member of the team' USING ERRCODE = 'check_violation';
    END IF;
    IF NOT (v_email = ANY(v_emails)) THEN
      v_emails := array_append(v_emails, v_email);
    END IF;
  END LOOP;

  v_total := 1 + coalesce(array_length(v_emails, 1), 0);
  IF v_total < 2 OR v_total > 5 THEN
    RAISE EXCEPTION 'Team size must be between 2 and 5 members' USING ERRCODE = 'check_violation';
  END IF;

  FOREACH v_email IN ARRAY v_emails LOOP
    SELECT * INTO v_existing FROM public.profiles WHERE email = v_email;
    IF FOUND AND (v_existing.team_id IS NOT NULL OR v_existing.role = 'admin') THEN
      RAISE EXCEPTION '% already belongs to another team', v_email USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  IF p_name IS NULL OR char_length(btrim(p_name)) < 2 OR char_length(btrim(p_name)) > 60 THEN
    RAISE EXCEPTION 'Team name must be between 2 and 60 characters' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.teams (name, team_code, qr_token, leader_id)
  VALUES (btrim(p_name), public.short_code(), public.secure_random_token(), v_uid)
  RETURNING * INTO v_team;

  UPDATE public.profiles
  SET role = 'leader', team_id = v_team.id, updated_at = now()
  WHERE id = v_uid;

  INSERT INTO public.team_members (team_id, profile_id) VALUES (v_team.id, v_uid);

  FOREACH v_email IN ARRAY v_emails LOOP
    INSERT INTO public.invitations (team_id, email, token, invited_by)
    VALUES (v_team.id, v_email, public.secure_random_token(), v_uid);

    SELECT * INTO v_existing FROM public.profiles WHERE email = v_email;
    IF FOUND AND v_existing.team_id IS NULL AND v_existing.role <> 'admin' THEN
      UPDATE public.profiles SET team_id = v_team.id, role = 'member', updated_at = now()
      WHERE id = v_existing.id;
      INSERT INTO public.team_members (team_id, profile_id) VALUES (v_team.id, v_existing.id);
      UPDATE public.invitations
      SET status = 'accepted', accepted_by = v_existing.id, accepted_at = now()
      WHERE team_id = v_team.id AND email = v_email AND status = 'pending';
    END IF;
  END LOOP;

  RETURN v_team;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: invite member by email (leader only, max 5)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.invite_member(p_team_id uuid, p_email text)
RETURNS public.invitations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_team public.teams%ROWTYPE;
  v_email text := lower(btrim(p_email));
  v_existing public.profiles%ROWTYPE;
  v_count integer;
  v_inv public.invitations%ROWTYPE;
BEGIN
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id;
  IF NOT FOUND OR v_team.leader_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Only the team leader can invite members' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Invalid email address' USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO v_count FROM public.team_members WHERE team_id = p_team_id;
  IF v_count >= 5 THEN
    RAISE EXCEPTION 'Team size cannot exceed 5 members' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_existing FROM public.profiles WHERE email = v_email;
  IF FOUND AND (v_existing.team_id IS NOT NULL OR v_existing.role = 'admin') THEN
    RAISE EXCEPTION '% already belongs to a team', v_email USING ERRCODE = 'check_violation';
  END IF;

  IF EXISTS (SELECT 1 FROM public.invitations
             WHERE team_id = p_team_id AND email = v_email AND status = 'pending') THEN
    RAISE EXCEPTION 'An invitation for this email is already pending' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.invitations (team_id, email, token, invited_by)
  VALUES (p_team_id, v_email, public.secure_random_token(), v_uid)
  RETURNING * INTO v_inv;

  IF FOUND AND v_existing.id IS NOT NULL THEN
    UPDATE public.profiles SET team_id = p_team_id, role = 'member', updated_at = now()
    WHERE id = v_existing.id;
    INSERT INTO public.team_members (team_id, profile_id) VALUES (p_team_id, v_existing.id);
    UPDATE public.invitations
    SET status = 'accepted', accepted_by = v_existing.id, accepted_at = now()
    WHERE id = v_inv.id;
  END IF;

  RETURN v_inv;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: remove member (leader only, cannot remove leader, min 2 members)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.remove_member(p_team_id uuid, p_profile_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_team public.teams%ROWTYPE;
  v_count integer;
  v_email text;
BEGIN
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id;
  IF NOT FOUND OR v_team.leader_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Only the team leader can remove members' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_profile_id = v_team.leader_id THEN
    RAISE EXCEPTION 'The leader cannot be removed' USING ERRCODE = 'check_violation';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.team_members
                 WHERE team_id = p_team_id AND profile_id = p_profile_id) THEN
    RAISE EXCEPTION 'Member not found in this team' USING ERRCODE = 'no_data_found';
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

CREATE OR REPLACE FUNCTION public.cancel_invitation(p_invitation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.invitations i
    JOIN public.teams t ON t.id = i.team_id
    WHERE i.id = p_invitation_id AND t.leader_id = v_uid AND i.status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Pending invitation not found for this team' USING ERRCODE = 'insufficient_privilege';
  END IF;
  UPDATE public.invitations SET status = 'revoked' WHERE id = p_invitation_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: submit / update project (one per team, server-time deadline)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_project(
  p_team_id uuid,
  p_presentation_type text,
  p_presentation_url text,
  p_presentation_storage_path text,
  p_presentation_file_name text,
  p_repository_url text
)
RETURNS public.submissions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_team public.teams%ROWTYPE;
  v_result public.submissions%ROWTYPE;
BEGIN
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id;
  IF NOT FOUND OR v_team.leader_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Only the team leader can submit the project' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_presentation_type NOT IN ('canva', 'google_slides', 'powerpoint') THEN
    RAISE EXCEPTION 'Unsupported presentation type' USING ERRCODE = 'check_violation';
  END IF;

  IF p_presentation_type = 'powerpoint'
     AND (p_presentation_storage_path IS NULL OR btrim(p_presentation_storage_path) = '') THEN
    RAISE EXCEPTION 'A PowerPoint file is required' USING ERRCODE = 'check_violation';
  END IF;

  IF p_presentation_type IN ('canva', 'google_slides')
     AND (p_presentation_url IS NULL OR p_presentation_url !~* '^https?://') THEN
    RAISE EXCEPTION 'A valid presentation link is required' USING ERRCODE = 'check_violation';
  END IF;

  IF p_repository_url IS NULL
     OR p_repository_url !~* '^https?://(www\.)?github\.com/[^/]+/[^/?#]+' THEN
    RAISE EXCEPTION 'A valid GitHub repository URL is required' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.submissions (
    team_id, presentation_type, presentation_url,
    presentation_storage_path, presentation_file_name, repository_url
  )
  VALUES (
    p_team_id, p_presentation_type,
    CASE WHEN p_presentation_type = 'powerpoint' THEN NULL ELSE btrim(p_presentation_url) END,
    CASE WHEN p_presentation_type = 'powerpoint' THEN btrim(p_presentation_storage_path) ELSE NULL END,
    CASE WHEN p_presentation_type = 'powerpoint' THEN btrim(COALESCE(p_presentation_file_name, 'presentation.pptx')) ELSE NULL END,
    btrim(p_repository_url)
  )
  ON CONFLICT (team_id) DO UPDATE SET
    presentation_type = EXCLUDED.presentation_type,
    presentation_url = EXCLUDED.presentation_url,
    presentation_storage_path = EXCLUDED.presentation_storage_path,
    presentation_file_name = EXCLUDED.presentation_file_name,
    repository_url = EXCLUDED.repository_url
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: admin QR ticket verification
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_ticket_token(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_team public.teams%ROWTYPE;
  v_members jsonb;
  v_verified timestamptz;
  v_already boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_team FROM public.teams WHERE qr_token = btrim(COALESCE(p_token, ''));
  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'full_name', p.full_name, 'email', p.email, 'is_leader', p.id = v_team.leader_id
  ) ORDER BY (p.id = v_team.leader_id) DESC, p.full_name), '[]'::jsonb)
  INTO v_members
  FROM public.team_members tm
  JOIN public.profiles p ON p.id = tm.profile_id
  WHERE tm.team_id = v_team.id;

  SELECT EXISTS (
    SELECT 1 FROM public.ticket_verifications WHERE team_id = v_team.id
  ) INTO v_already;
  SELECT min(verified_at) INTO v_verified FROM public.ticket_verifications WHERE team_id = v_team.id;

  INSERT INTO public.ticket_verifications (team_id, verified_by, method)
  VALUES (v_team.id, (SELECT auth.uid()), 'qr');

  RETURN jsonb_build_object(
    'found', true,
    'already_verified', v_already,
    'first_verified_at', v_verified,
    'team', jsonb_build_object(
      'id', v_team.id,
      'name', v_team.name,
      'team_code', v_team.team_code,
      'status', v_team.status,
      'created_at', v_team.created_at,
      'member_count', jsonb_array_length(v_members),
      'members', v_members
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.regenerate_qr_token(p_team_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;
  v_token := public.secure_random_token();
  UPDATE public.teams SET qr_token = v_token, updated_at = now() WHERE id = p_team_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Team not found' USING ERRCODE = 'no_data_found';
  END IF;
  RETURN v_token;
END;
$$;

-- ---------------------------------------------------------------------------
-- Updated-at trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_teams ON public.teams;
CREATE TRIGGER trg_touch_teams BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_touch_profiles ON public.profiles;
CREATE TRIGGER trg_touch_profiles BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_touch_settings ON public.event_settings;
CREATE TRIGGER trg_touch_settings BEFORE UPDATE ON public.event_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_touch_announcements ON public.announcements;
CREATE TRIGGER trg_touch_announcements BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_touch_schedule ON public.schedule_items;
CREATE TRIGGER trg_touch_schedule BEFORE UPDATE ON public.schedule_items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_touch_submissions ON public.submissions;
CREATE TRIGGER trg_touch_submissions BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
