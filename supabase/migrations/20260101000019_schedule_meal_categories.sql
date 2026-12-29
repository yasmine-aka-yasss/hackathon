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