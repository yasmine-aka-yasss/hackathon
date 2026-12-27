-- Correction audit must survive deletion of the referenced attendance row.
ALTER TABLE public.attendance_audit
  DROP CONSTRAINT IF EXISTS attendance_audit_attendance_record_id_fkey;
ALTER TABLE public.attendance_audit
  ADD CONSTRAINT attendance_audit_attendance_record_id_fkey
  FOREIGN KEY (attendance_record_id)
  REFERENCES public.attendance_records(id)
  ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.remove_attendance(p_profile_id uuid, p_schedule_item_id uuid, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;

  SELECT id INTO v_id
  FROM public.attendance_records
  WHERE profile_id = p_profile_id AND schedule_item_id = p_schedule_item_id;

  IF v_id IS NULL THEN
    RETURN false;
  END IF;

  -- Record the correction before deleting so the audit row is never lost.
  INSERT INTO public.attendance_audit (attendance_record_id, profile_id, schedule_item_id, action, performed_by, note)
  VALUES (v_id, p_profile_id, p_schedule_item_id, 'delete', auth.uid(), p_note);

  DELETE FROM public.attendance_records WHERE id = v_id;

  RETURN true;
END;
$$;
