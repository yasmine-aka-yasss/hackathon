-- Remove anonymous read access to schedule_items; only authenticated users may read.
DROP POLICY IF EXISTS "schedule_anon_read" ON public.schedule_items;
DROP POLICY IF EXISTS "schedule_public_read" ON public.schedule_items;
-- Recreate an authenticated-only read policy if one exists for authenticated.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'schedule_items' AND policyname = 'schedule_authenticated_read'
  ) THEN
    CREATE POLICY "schedule_authenticated_read" ON public.schedule_items
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
