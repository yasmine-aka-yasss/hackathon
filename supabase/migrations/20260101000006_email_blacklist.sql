-- CyberTrace Hackathon — email blacklist for access control
-- Admins can block emails from signing in or registering.

CREATE TABLE IF NOT EXISTS public.email_blacklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS email_blacklist_email_idx ON public.email_blacklist (lower(email));

ALTER TABLE public.email_blacklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY email_blacklist_admin_all ON public.email_blacklist
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
