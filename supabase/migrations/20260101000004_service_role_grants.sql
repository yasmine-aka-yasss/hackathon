-- CyberTrace Hackathon — service_role database grants
-- Newer Supabase projects do not automatically grant table privileges to
-- service_role for tables created via the SQL Editor. The server-side admin
-- client (src/lib/supabase/admin.ts) uses the service-role key to read/write
-- teams, event_settings, submissions, invitations and announcements.
-- anon/authenticated remain restricted by RLS; event_settings stays revoked
-- from anon/authenticated (topic content is never exposed before reveal).

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

-- Re-assert that non-admin keys still cannot read the private event_settings table.
REVOKE ALL ON TABLE public.event_settings FROM anon, authenticated;
