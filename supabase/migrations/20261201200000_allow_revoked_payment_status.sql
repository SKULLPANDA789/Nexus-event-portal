ALTER TABLE public.registrations
DROP CONSTRAINT IF EXISTS registrations_payment_status_check;

ALTER TABLE public.registrations
ADD CONSTRAINT registrations_payment_status_check
CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REVOKED'));
