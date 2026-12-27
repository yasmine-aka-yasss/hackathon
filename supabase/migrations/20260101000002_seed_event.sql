
-- CyberTrace Hackathon — default event configuration

INSERT INTO public.event_settings (
  id, event_name, club_name, topic_published,
  topic_title, topic_overview, objectives, requirements, constraints,
  grading_criteria, reveal_at, deadline_at, countdown_target_at,
  event_start_at, event_end_at, registration_open
)
VALUES (
  1, 'Hackathon', 'CyberTrace', false,
  'To be announced',
  'The challenge topic will be revealed to all registered teams at the scheduled time.',
  '[]'::jsonb,
  '[]'::jsonb,
  '[]'::jsonb,
  '[
    {"name": "Technical quality", "weight": 30, "description": "Correctness, architecture and code quality"},
    {"name": "Innovation", "weight": 25, "description": "Originality and creativity of the solution"},
    {"name": "Presentation", "weight": 25, "description": "Clarity, storytelling and demo"},
    {"name": "Impact & feasibility", "weight": 20, "description": "Real-world usefulness and completeness"}
  ]'::jsonb,
  now() + interval '7 days',
  now() + interval '14 days',
  now() + interval '7 days',
  now() + interval '7 days',
  now() + interval '8 days',
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.announcements (title, body, pinned)
SELECT v.title, v.body, v.pinned
FROM (VALUES
  ('Welcome to CyberTrace Hackathon', 'Registration is open! Form a team of 2 to 5 members and get ready to build.', true),
  ('Topic reveal', 'The challenge topic will be published on the project page at the scheduled reveal time. Stay tuned.', false)
) AS v(title, body, pinned)
WHERE NOT EXISTS (
  SELECT 1 FROM public.announcements
);

INSERT INTO public.schedule_items (
  title, description, category, starts_at, ends_at, location
)
SELECT v.title, v.description, v.category, v.starts_at, v.ends_at, v.location
FROM (VALUES
  ('Opening ceremony & registration check-in', 'Team check-in, QR ticket verification and event kickoff.', 'ceremony', now() + interval '7 days', now() + interval '7 days 1 hour', 'Main Auditorium'),
  ('Topic reveal & briefing', 'Official challenge announcement and Q&A.', 'activity', now() + interval '7 days 1 hour', now() + interval '7 days 2 hours', 'Main Auditorium'),
  ('Hacking begins', 'Start building your solution.', 'activity', now() + interval '7 days 2 hours', now() + interval '8 days 3 hours', 'Lab A & B'),
  ('Lunch break', 'Food and refreshments provided.', 'break', now() + interval '7 days 7 hours', now() + interval '7 days 8 hours', 'Cafeteria'),
  ('Workshop: Git & collaboration', 'Hands-on session on branching, reviews and teamwork.', 'workshop', now() + interval '7 days 9 hours', now() + interval '7 days 10 hours', 'Lab A'),
  ('Submission deadline', 'Upload your presentation and GitHub repository before the deadline.', 'activity', now() + interval '8 days 3 hours', now() + interval '8 days 4 hours', 'Online'),
  ('Demo day & awards', 'Team presentations, judging and closing ceremony.', 'ceremony', now() + interval '8 days 5 hours', now() + interval '8 days 8 hours', 'Main Auditorium')
) AS v(title, description, category, starts_at, ends_at, location)
WHERE NOT EXISTS (
  SELECT 1 FROM public.schedule_items
);
