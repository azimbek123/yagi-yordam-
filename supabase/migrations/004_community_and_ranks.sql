-- City Callouts (Hashar / Shaharga chaqirish - max 2 per month per user)
CREATE TABLE IF NOT EXISTS public.city_callouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  region TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  event_date DATE NOT NULL,
  event_time TEXT NOT NULL,
  participants_count INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.callout_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  callout_id UUID NOT NULL REFERENCES public.city_callouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(callout_id, user_id)
);

-- Optional user location for nearby Telegram bot alerts
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS region TEXT,
  ADD COLUMN IF NOT EXISTS notify_nearby BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_city_callouts_date ON public.city_callouts(event_date);
CREATE INDEX IF NOT EXISTS idx_city_callouts_user ON public.city_callouts(user_id, created_at);

