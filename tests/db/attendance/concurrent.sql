\set ON_ERROR_STOP off
SELECT set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000a0','role','authenticated')::text, false);
SELECT public.record_attendance_token('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','22222222-2222-2222-2222-222222222221') AS result;
