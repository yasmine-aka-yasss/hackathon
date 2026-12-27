-- Revoke all privileges on public.public_project_settings from anon and authenticated, then grant only SELECT.
REVOKE ALL ON TABLE public.public_project_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.public_project_settings TO anon, authenticated;
