-- Add optional social / reference URLs to help requests
ALTER TABLE public.requests
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS telegram_url TEXT,
  ADD COLUMN IF NOT EXISTS other_url TEXT;

