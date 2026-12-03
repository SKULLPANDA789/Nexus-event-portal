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
    whatsapp_group_url TEXT,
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
    razorpay_order_id TEXT UNIQUE,
    razorpay_payment_id TEXT UNIQUE,
    utr_number TEXT UNIQUE,
    payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REVOKED')),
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
CREATE UNIQUE INDEX idx_unique_paid_email ON public.registrations (LOWER(email)) WHERE payment_status = 'PAID';

CREATE OR REPLACE FUNCTION public.enforce_registration_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    event_capacity INTEGER;
    paid_count INTEGER;
BEGIN
    IF NEW.payment_status <> 'PAID' OR (TG_OP = 'UPDATE' AND OLD.payment_status = 'PAID') THEN
        RETURN NEW;
    END IF;

    SELECT max_capacity INTO event_capacity
    FROM public.active_event
    WHERE id = 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'Active event is unavailable';
    END IF;

    SELECT COUNT(*) INTO paid_count
    FROM public.registrations
    WHERE payment_status = 'PAID' AND id <> NEW.id;

    IF paid_count >= event_capacity THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'Registrations are full for this event';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_registration_capacity_before_paid
BEFORE INSERT OR UPDATE OF payment_status ON public.registrations
FOR EACH ROW
EXECUTE FUNCTION public.enforce_registration_capacity();

ALTER TABLE public.active_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active_event"
ON public.active_event FOR SELECT USING (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.active_event TO anon, authenticated;
GRANT ALL PRIVILEGES ON public.active_event, public.registrations TO service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES ('event-posters', 'event-posters', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read event posters"
ON storage.objects FOR SELECT USING (bucket_id = 'event-posters');
