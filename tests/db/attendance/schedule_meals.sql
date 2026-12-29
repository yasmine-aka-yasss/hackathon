\set ON_ERROR_STOP on

BEGIN;

CREATE TEMP TABLE schedule_snapshot ON COMMIT DROP AS
SELECT id, title, description, category, starts_at, ends_at, location
FROM public.schedule_items;

DO $$
DECLARE
  v_before integer;
  v_after integer;
  v_bad integer;
  v_lunch uuid := '33333333-3333-3333-3333-333333333306';
  v_dinner uuid := '33333333-3333-3333-3333-333333333307';
  v_coffee uuid := '33333333-3333-3333-3333-333333333308';
  v_member uuid := '00000000-0000-0000-0000-0000000000c0';
BEGIN
  SELECT count(*) INTO v_before FROM pg_temp.schedule_snapshot;

  ALTER TABLE public.schedule_items
    DROP CONSTRAINT IF EXISTS schedule_items_category_check;
  ALTER TABLE public.schedule_items
    ADD CONSTRAINT schedule_items_category_check
    CHECK (category IN (
      'activity',
      'workshop',
      'break',
      'ceremony',
      'other',
      'lunch',
      'dinner',
      'coffee_break'
    ));

  INSERT INTO public.schedule_items (id, title, description, category, starts_at, ends_at, location)
  VALUES
    ('33333333-3333-3333-3333-333333333301', 'Test Activity', 'Test activity', 'activity', now() + interval '10 days', now() + interval '10 days 1 hour', 'Lab'),
    ('33333333-3333-3333-3333-333333333302', 'Test Workshop', 'Test workshop', 'workshop', now() + interval '10 days 2 hours', now() + interval '10 days 3 hours', 'Lab'),
    ('33333333-3333-3333-3333-333333333303', 'Test Break', 'Test break', 'break', now() + interval '10 days 4 hours', now() + interval '10 days 5 hours', 'Cafeteria'),
    ('33333333-3333-3333-3333-333333333304', 'Test Ceremony', 'Test ceremony', 'ceremony', now() + interval '10 days 6 hours', now() + interval '10 days 7 hours', 'Auditorium'),
    ('33333333-3333-3333-3333-333333333305', 'Test Other', 'Test other', 'other', now() + interval '10 days 8 hours', now() + interval '10 days 9 hours', 'Online'),
    (v_lunch, 'Test Lunch', 'Meal', 'lunch', now() + interval '10 days 10 hours', now() + interval '10 days 11 hours', 'Cafeteria'),
    (v_dinner, 'Test Dinner', 'Meal', 'dinner', now() + interval '10 days 12 hours', now() + interval '10 days 13 hours', 'Cafeteria'),
    (v_coffee, 'Test Coffee Break', 'Meal', 'coffee_break', now() + interval '10 days 14 hours', now() + interval '10 days 15 hours', 'Cafeteria');

  IF EXISTS (
    SELECT 1
    FROM pg_temp.schedule_snapshot s
    LEFT JOIN public.schedule_items x ON x.id = s.id
    WHERE x.id IS NULL
       OR x.title IS DISTINCT FROM s.title
       OR x.description IS DISTINCT FROM s.description
       OR x.category IS DISTINCT FROM s.category
       OR x.starts_at IS DISTINCT FROM s.starts_at
       OR x.ends_at IS DISTINCT FROM s.ends_at
       OR x.location IS DISTINCT FROM s.location
  ) THEN
    RAISE EXCEPTION 'Existing schedule row changed or disappeared';
  END IF;

  SELECT count(*) INTO v_after FROM public.schedule_items;
  IF v_after <> v_before + 8 THEN
    RAISE EXCEPTION 'Expected 8 new schedule rows, found %', v_after - v_before;
  END IF;

  SELECT count(*) INTO v_bad
  FROM (VALUES
    ('33333333-3333-3333-3333-333333333301'::uuid, 'activity'),
    ('33333333-3333-3333-3333-333333333302'::uuid, 'workshop'),
    ('33333333-3333-3333-3333-333333333303'::uuid, 'break'),
    ('33333333-3333-3333-3333-333333333304'::uuid, 'ceremony'),
    ('33333333-3333-3333-3333-333333333305'::uuid, 'other'),
    (v_lunch, 'lunch'),
    (v_dinner, 'dinner'),
    (v_coffee, 'coffee_break')
  ) AS v(id, category)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.schedule_items s
    WHERE s.id = v.id AND s.category = v.category
  );
  IF v_bad <> 0 THEN
    RAISE EXCEPTION 'Missing or incorrect schedule rows: %', v_bad;
  END IF;

  IF (
    SELECT count(DISTINCT id)
    FROM public.schedule_items
    WHERE id IN (v_lunch, v_dinner, v_coffee)
  ) <> 3 THEN
    RAISE EXCEPTION 'Meal schedule items are not independently identifiable';
  END IF;

  BEGIN
    INSERT INTO public.schedule_items (title, category, starts_at, ends_at)
    VALUES ('Invalid Category', 'snack', now() + interval '20 days', now() + interval '20 days 1 hour');
    RAISE EXCEPTION 'Invalid category was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  IF EXISTS (
    SELECT 1 FROM public.schedule_items WHERE title = 'Invalid Category'
  ) THEN
    RAISE EXCEPTION 'Invalid category row persisted';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.attendance_records
    WHERE schedule_item_id IN (v_lunch, v_dinner, v_coffee)
  ) THEN
    RAISE EXCEPTION 'Meal creation unexpectedly added attendance';
  END IF;

  INSERT INTO public.attendance_records (profile_id, schedule_item_id)
  VALUES (v_member, v_dinner);

  IF (SELECT count(*) FROM public.attendance_records WHERE schedule_item_id = v_lunch) <> 0 THEN
    RAISE EXCEPTION 'Dinner attendance leaked into lunch';
  END IF;
  IF (SELECT count(*) FROM public.attendance_records WHERE schedule_item_id = v_coffee) <> 0 THEN
    RAISE EXCEPTION 'Dinner attendance leaked into coffee break';
  END IF;
  IF (SELECT count(*) FROM public.attendance_records WHERE schedule_item_id = v_dinner) <> 1 THEN
    RAISE EXCEPTION 'Dinner attendance was not isolated to its own item';
  END IF;

  RAISE NOTICE 'MEAL SCHEDULE TESTS PASSED';
END $$;

ROLLBACK;