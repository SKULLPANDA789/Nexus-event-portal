CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.active_event (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    club_name TEXT NOT NULL DEFAULT 'NEXUS',
    club_tagline TEXT NOT NULL DEFAULT 'TURNING IDEAS INTO EXPERIENCES',
    title TEXT NOT NULL DEFAULT 'Nexus Flagship Tech Event',
    subtitle TEXT,
    description TEXT NOT NULL DEFAULT 'Join us for an immersive technical experience.',
    event_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
    venue TEXT NOT NULL DEFAULT 'Main Auditorium',
    ticket_price_inr INTEGER NOT NULL DEFAULT 100 CHECK (ticket_price_inr >= 0),
    max_capacity INTEGER NOT NULL DEFAULT 200 CHECK (max_capacity > 0),
    poster_url TEXT,
    is_registration_open BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by TEXT
);

INSERT INTO public.active_event (id, title, description, venue, ticket_price_inr)
VALUES (
    1,
    'NEXUS HACK & BUILD 2026',
    'Flagship technical event hosted by Club Nexus. Register now to secure your spot and receive your verified digital entry pass.',
    'College Main Auditorium',
    150
) ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    usn TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    department TEXT,
    semester TEXT,
    amount_paid_inr INTEGER NOT NULL,
    razorpay_order_id TEXT UNIQUE NOT NULL,
    razorpay_payment_id TEXT UNIQUE,
    payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED')),
    qr_token TEXT UNIQUE,
    checked_in BOOLEAN NOT NULL DEFAULT FALSE,
    checked_in_at TIMESTAMPTZ,
    checked_in_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_registrations_usn ON public.registrations (LOWER(usn));
CREATE INDEX idx_registrations_email ON public.registrations (LOWER(email));
CREATE INDEX idx_registrations_payment_status ON public.registrations (payment_status);
CREATE INDEX idx_registrations_qr_token ON public.registrations (qr_token);
CREATE UNIQUE INDEX idx_unique_paid_usn ON public.registrations (LOWER(usn)) WHERE payment_status = 'PAID';

ALTER TABLE public.active_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active_event"
ON public.active_event FOR SELECT USING (true);

CREATE POLICY "Authenticated update active_event"
ON public.active_event FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.active_event TO anon, authenticated;
GRANT UPDATE ON public.active_event TO authenticated;
GRANT ALL PRIVILEGES ON public.active_event, public.registrations TO service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES ('event-posters', 'event-posters', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read event posters"
ON storage.objects FOR SELECT USING (bucket_id = 'event-posters');

CREATE POLICY "Authenticated upload event posters"
ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'event-posters');

CREATE POLICY "Authenticated update event posters"
ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'event-posters');

CREATE POLICY "Authenticated delete event posters"
ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'event-posters');
