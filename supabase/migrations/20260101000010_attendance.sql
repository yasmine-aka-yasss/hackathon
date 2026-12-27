-- Step 1: Attendance tracking schema (QR-based)
-- 1) Extend schedule_items categories to include dinner and coffee_break
ALTER TABLE public.schedule_items DROP CONSTRAINT IF EXISTS schedule_items_category_check;
ALTER TABLE public.schedule_items
  ADD CONSTRAINT schedule_items_category_check
  CHECK (category IN ('activity','workshop','break','ceremony','other','dinner','coffee_break'));

-- 2) Attendance records: one row per participant per schedule event
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  schedule_item_id uuid NOT NULL REFERENCES public.schedule_items(id) ON DELETE CASCADE,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  corrected boolean NOT NULL DEFAULT false,
  correction_note text,
  UNIQUE (profile_id, schedule_item_id)
);

CREATE INDEX IF NOT EXISTS attendance_profile_idx ON public.attendance_records (profile_id);
CREATE INDEX IF NOT EXISTS attendance_event_idx ON public.attendance_records (schedule_item_id);

-- 3) Audit log for corrections
CREATE TABLE IF NOT EXISTS public.attendance_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_record_id uuid REFERENCES public.attendance_records(id) ON DELETE SET NULL,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  schedule_item_id uuid NOT NULL REFERENCES public.schedule_items(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('create','delete','correct')),
  performed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  performed_at timestamptz NOT NULL DEFAULT now(),
  note text
);
