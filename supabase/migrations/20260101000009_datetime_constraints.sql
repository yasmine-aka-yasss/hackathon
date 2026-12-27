-- Enforce start < end for schedule items and event settings (safe: only adds constraints).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'schedule_items_end_after_start') THEN
    ALTER TABLE public.schedule_items
      ADD CONSTRAINT schedule_items_end_after_start CHECK (ends_at > starts_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_settings_end_after_start') THEN
    ALTER TABLE public.event_settings
      ADD CONSTRAINT event_settings_end_after_start CHECK (event_end_at IS NULL OR event_start_at IS NULL OR event_end_at > event_start_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_settings_deadline_after_reveal') THEN
    ALTER TABLE public.event_settings
      ADD CONSTRAINT event_settings_deadline_after_reveal CHECK (deadline_at > reveal_at);
  END IF;
END $$;
