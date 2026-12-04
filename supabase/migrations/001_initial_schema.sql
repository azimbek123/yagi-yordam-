-- ============================================================================
-- Yordam - Uzbekistan Charity & Donation Platform
-- Initial Database Schema, Triggers, Indexes & Row Level Security (RLS)
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- User profiles (Telegram-only authentication)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  telegram_id BIGINT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT 'User',
  username TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'super_admin')),
  language TEXT NOT NULL DEFAULT 'uz' CHECK (language IN ('uz', 'ru', 'en')),
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin registry (tracks admins & super_admins by Telegram ID or username)
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  telegram_id BIGINT UNIQUE NOT NULL,
  username TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  added_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Help request categories (multilingual)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'heart',
  color TEXT NOT NULL DEFAULT '#ef4444',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Help requests
CREATE TABLE IF NOT EXISTS public.requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  region TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  phone TEXT NOT NULL,
  bank_card TEXT NOT NULL,
  amount_needed BIGINT NOT NULL CHECK (amount_needed > 0),
  amount_collected BIGINT NOT NULL DEFAULT 0 CHECK (amount_collected >= 0),
  urgency TEXT NOT NULL DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Request photos and proof documents
CREATE TABLE IF NOT EXISTS public.request_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'photo' CHECK (type IN ('photo', 'proof')),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Donations reported by users and confirmed by admins
CREATE TABLE IF NOT EXISTS public.donations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  donor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  donor_name TEXT,
  amount BIGINT NOT NULL CHECK (amount > 0),
  receipt_url TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- In-app & Telegram notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin audit log
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One-time Telegram login tokens
CREATE TABLE IF NOT EXISTS public.auth_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token TEXT UNIQUE NOT NULL,
  code TEXT NOT NULL,
  telegram_id BIGINT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Global platform settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name TEXT NOT NULL DEFAULT 'Yordam',
  logo_url TEXT,
  default_language TEXT NOT NULL DEFAULT 'uz' CHECK (default_language IN ('uz', 'ru', 'en')),
  enabled_languages TEXT[] NOT NULL DEFAULT ARRAY['uz', 'ru', 'en'],
  max_requests_per_user INT NOT NULL DEFAULT 3 CHECK (max_requests_per_user >= 1 AND max_requests_per_user <= 20),
  announcement_uz TEXT DEFAULT '',
  announcement_ru TEXT DEFAULT '',
  announcement_en TEXT DEFAULT '',
  announcement_active BOOLEAN NOT NULL DEFAULT FALSE,
  bot_username TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_telegram_id ON public.profiles(telegram_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE INDEX IF NOT EXISTS idx_requests_status ON public.requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_lat_lng ON public.requests(lat, lng);
CREATE INDEX IF NOT EXISTS idx_requests_category ON public.requests(category_id);
CREATE INDEX IF NOT EXISTS idx_requests_region ON public.requests(region);
CREATE INDEX IF NOT EXISTS idx_requests_user_id ON public.requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_urgency ON public.requests(urgency);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON public.requests(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_images_request_id ON public.request_images(request_id);
CREATE INDEX IF NOT EXISTS idx_donations_request_id ON public.donations(request_id);
CREATE INDEX IF NOT EXISTS idx_donations_status ON public.donations(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_token ON public.auth_tokens(token);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_code ON public.auth_tokens(code);

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- Generic updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_requests_updated_at ON public.requests;
CREATE TRIGGER trg_requests_updated_at
  BEFORE UPDATE ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enforce max requests per user (default 3, configurable in site_settings)
CREATE OR REPLACE FUNCTION public.enforce_request_limit()
RETURNS TRIGGER AS $$
DECLARE
  user_role TEXT;
  current_count INT;
  max_limit INT;
BEGIN
  SELECT role INTO user_role FROM public.profiles WHERE id = NEW.user_id;
  -- Admins/super_admins can create unlimited map markers
  IF user_role IN ('admin', 'super_admin') THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(max_requests_per_user, 3) INTO max_limit FROM public.site_settings WHERE id = 1;
  IF max_limit IS NULL THEN
    max_limit := 3;
  END IF;

  SELECT COUNT(*) INTO current_count
  FROM public.requests
  WHERE user_id = NEW.user_id;

  IF current_count >= max_limit THEN
    RAISE EXCEPTION 'Request limit reached (%/%). You cannot create more help requests.', current_count, max_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_request_limit ON public.requests;
CREATE TRIGGER trg_enforce_request_limit
  BEFORE INSERT ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_request_limit();

-- Automatically recalculate requests.amount_collected when donations change
CREATE OR REPLACE FUNCTION public.recalculate_request_collected()
RETURNS TRIGGER AS $$
DECLARE
  target_request_id UUID;
BEGIN
  target_request_id := COALESCE(NEW.request_id, OLD.request_id);

  UPDATE public.requests
  SET amount_collected = COALESCE((
    SELECT SUM(amount)
    FROM public.donations
    WHERE request_id = target_request_id AND status = 'confirmed'
  ), 0)
  WHERE id = target_request_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_recalculate_collected ON public.donations;
CREATE TRIGGER trg_recalculate_collected
  AFTER INSERT OR UPDATE OF status, amount OR DELETE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_request_collected();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Helper function to check if current JWT user is admin/super_admin
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid()),
    'anon'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT public.current_user_role() IN ('admin', 'super_admin');
$$ LANGUAGE sql STABLE SECURITY DEFINER;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Categories policies
CREATE POLICY "Public can read active categories" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.is_admin());

-- Requests policies
CREATE POLICY "Public can read approved requests" ON public.requests
  FOR SELECT USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can create own requests" ON public.requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own requests" ON public.requests
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can delete own requests" ON public.requests
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- Request images policies
CREATE POLICY "Public can view images of approved requests" ON public.request_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.requests r
      WHERE r.id = request_id AND (r.status = 'approved' OR r.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Users can manage images of own requests" ON public.request_images
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.requests r
      WHERE r.id = request_id AND (r.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Donations policies
CREATE POLICY "Public can view confirmed donations" ON public.donations
  FOR SELECT USING (status = 'confirmed' OR donor_id = auth.uid() OR public.is_admin());

CREATE POLICY "Anyone can report a donation" ON public.donations
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Admins manage donations" ON public.donations
  FOR UPDATE USING (public.is_admin());

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can mark own notifications read" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());

-- Admins & Audit logs (admin only)
CREATE POLICY "Admins view admins table" ON public.admins
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Super admins manage admins" ON public.admins
  FOR ALL USING (public.current_user_role() = 'super_admin');

CREATE POLICY "Admins view audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- Site settings
CREATE POLICY "Public can read site settings" ON public.site_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins update site settings" ON public.site_settings
  FOR UPDATE USING (public.is_admin());

-- ============================================================================
-- 5. STORAGE BUCKETS (runnable in Supabase SQL editor)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('request-media', 'request-media', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read request-media" ON storage.objects
  FOR SELECT USING (bucket_id IN ('request-media', 'receipts'));

CREATE POLICY "Authenticated upload media" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id IN ('request-media', 'receipts'));

