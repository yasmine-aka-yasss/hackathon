-- Attendance integration fixture (isolated test DB, non-production)
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000000a0','admin@test.local'),
  ('00000000-0000-0000-0000-0000000000b0','leader@test.local'),
  ('00000000-0000-0000-0000-0000000000c0','member1@test.local'),
  ('00000000-0000-0000-0000-0000000000d0','member2@test.local'),
  ('00000000-0000-0000-0000-0000000000e0','invited@test.local'),
  ('00000000-0000-0000-0000-0000000000f0','deleted@test.local')
ON CONFLICT (id) DO NOTHING;

TRUNCATE public.attendance_audit, public.attendance_records, public.schedule_items, public.team_members, public.teams, public.profiles CASCADE;
INSERT INTO public.profiles (id, email, full_name, role, team_id) VALUES
  ('00000000-0000-0000-0000-0000000000a0','admin@test.local','Admin','member',NULL),
  ('00000000-0000-0000-0000-0000000000b0','leader@test.local','Leader','member',NULL),
  ('00000000-0000-0000-0000-0000000000c0','member1@test.local','Member One','member',NULL),
  ('00000000-0000-0000-0000-0000000000d0','member2@test.local','Member Two','member',NULL),
  ('00000000-0000-0000-0000-0000000000e0','invited@test.local','Invited','member',NULL),
  ('00000000-0000-0000-0000-0000000000f0','deleted@test.local','Deleted','member',NULL)
ON CONFLICT (id) DO NOTHING;


UPDATE public.profiles SET role='admin' WHERE id='00000000-0000-0000-0000-0000000000a0';
UPDATE public.profiles SET role='member' WHERE id IN ('00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d0','00000000-0000-0000-0000-0000000000e0','00000000-0000-0000-0000-0000000000f0');

INSERT INTO public.teams (id, name, team_code, qr_token, leader_id) VALUES
  ('11111111-1111-1111-1111-111111111111','Team A','TEAMA','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','00000000-0000-0000-0000-0000000000b0')
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles SET role='leader', team_id='11111111-1111-1111-1111-111111111111' WHERE id='00000000-0000-0000-0000-0000000000b0';

UPDATE public.profiles SET team_id='11111111-1111-1111-1111-111111111111'
WHERE id IN ('00000000-0000-0000-0000-0000000000b0','00000000-0000-0000-0000-0000000000c0','00000000-0000-0000-0000-0000000000d0');

INSERT INTO public.team_members (team_id, profile_id) VALUES
  ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-0000000000b0'),
  ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-0000000000c0'),
  ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-0000000000d0')
ON CONFLICT DO NOTHING;

INSERT INTO public.schedule_items (id, title, category, starts_at, ends_at) VALUES
  ('22222222-2222-2222-2222-222222222221','Dinner 1','dinner', now() + interval '1 day', now() + interval '1 day 1 hour'),
  ('22222222-2222-2222-2222-222222222222','Coffee Break 1','coffee_break', now() + interval '2 days', now() + interval '2 days 1 hour'),
  ('22222222-2222-2222-2222-222222222223','Coffee Break 2','coffee_break', now() + interval '3 days', now() + interval '3 days 1 hour'),
  ('22222222-2222-2222-2222-222222222224','Workshop','activity', now() + interval '4 days', now() + interval '4 days 2 hours')
ON CONFLICT (id) DO NOTHING;
