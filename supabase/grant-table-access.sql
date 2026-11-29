GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.active_event TO anon, authenticated;
GRANT UPDATE ON public.active_event TO authenticated;
GRANT ALL PRIVILEGES ON public.active_event, public.registrations TO service_role;
