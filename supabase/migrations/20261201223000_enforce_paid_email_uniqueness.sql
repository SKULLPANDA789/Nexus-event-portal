CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_paid_email
ON public.registrations (LOWER(email))
WHERE payment_status = 'PAID';
