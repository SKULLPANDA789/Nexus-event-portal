ALTER TABLE public.active_event
ADD COLUMN IF NOT EXISTS whatsapp_group_url TEXT;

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

DROP TRIGGER IF EXISTS enforce_registration_capacity_before_paid ON public.registrations;

CREATE TRIGGER enforce_registration_capacity_before_paid
BEFORE INSERT OR UPDATE OF payment_status ON public.registrations
FOR EACH ROW
EXECUTE FUNCTION public.enforce_registration_capacity();
