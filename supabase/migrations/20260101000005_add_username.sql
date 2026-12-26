-- CyberTrace Hackathon — username on profiles (new registration flow)
-- Adds a unique, case-insensitive username (3-30 chars: letters, numbers, underscores).
-- Existing accounts keep working: the column is nullable and backfilled.
-- New users get full_name = username via the signup trigger.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text;

-- Backfill existing accounts from their email local part so nothing breaks.
UPDATE public.profiles
SET username = lower(split_part(email, '@', 1))
WHERE username IS NULL;

-- Sanitize backfilled values to the allowed alphabet.
UPDATE public.profiles
SET username = regexp_replace(username, '[^a-z0-9_]', '', 'g')
WHERE username IS NOT NULL AND username !~ '^[a-z0-9_]+$';

-- Unique, case-insensitive username (multiple NULLs still allowed for old accounts).
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique_idx
  ON public.profiles (lower(username)) WHERE username IS NOT NULL;

-- Recreate the signup trigger: persist username + full_name (username for new users),
-- keep auto-linking pending member invitations.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(btrim(COALESCE(new.email, '')));
  v_username text;
  v_inv public.invitations%ROWTYPE;
  v_count integer;
BEGIN
  IF v_email = '' THEN
    RETURN new;
  END IF;

  v_username := lower(btrim(COALESCE(NULLIF(new.raw_user_meta_data->>'username', ''), split_part(v_email, '@', 1))));
  v_username := regexp_replace(coalesce(v_username, ''), '[^a-z0-9_]', '', 'g');
  IF char_length(v_username) > 30 THEN
    v_username := left(v_username, 30);
  END IF;
  IF char_length(v_username) < 3 THEN
    v_username := 'member';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, username, role)
  VALUES (new.id, v_email, v_username, v_username, 'member')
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
