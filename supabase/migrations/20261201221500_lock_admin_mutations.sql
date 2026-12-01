DROP POLICY IF EXISTS "Authenticated update active_event" ON public.active_event;
REVOKE UPDATE ON public.active_event FROM authenticated;

DROP POLICY IF EXISTS "Authenticated upload event posters" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update event posters" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete event posters" ON storage.objects;
