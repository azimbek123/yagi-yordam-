# Yordam — Uzbekistan Charity & Donation Map Platform

A production-ready, mobile-first, full-stack charity and donation platform for Uzbekistan built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase**, **Leaflet**, **grammY (Telegram Bot)**, and **next-intl** (`uz` default, `ru`, `en`).

---

## Features

- **Interactive Uzbekistan Map**: Full-screen OpenStreetMap + Leaflet map with category-colored SVG pins, marker clustering, "Near me" geolocation, and list view toggle.
- **Mobile-First Detail Sheet & Donation Flow**: Bottom sheet (mobile) / side panel (desktop) with photo gallery, progress bar, verified badge, one-tap bank card copy, share button, and "I donated" reporting with optional receipt upload.
- **Telegram-Only Authentication**: Passwordless login via Telegram Bot (`/start` -> share phone contact -> one-time magic link or 6-digit code) + Telegram Login Widget with server-side HMAC-SHA256 verification and `httpOnly` JWT cookies.
- **User Request CRUD**: Users can create up to 3 help requests (enforced in both UI and PostgreSQL trigger), pick exact location on the map, upload up to 5 photos + proof documents, track moderation status, and receive Telegram bot notifications.
- **SaaS-Grade Admin Dashboard**: Overview with gradient stat cards, monthly/category/region charts, calendar widget, request moderation (bulk approve/reject with reason), interactive map management, multilingual category CRUD, user & super-admin management, donation confirmation + CSV export, site settings, audit logs, and Telegram broadcast.
- **3 Languages & Dark/Light Mode**: Uzbek (`uz`), Russian (`ru`), English (`en`), persisted theme toggle, and installable PWA support.

---

## Project Structure

```text
├── messages/                  # i18n translations (uz.json, ru.json, en.json)
├── public/                    # PWA manifest.json, sw.js, icon.svg
├── supabase/migrations/       # 001_initial_schema.sql & 002_seed_data.sql
├── src/
│   ├── app/
│   │   ├── api/               # REST API routes (auth, requests, donations, upload, telegram, admin/*)
│   │   ├── admin/             # Protected SaaS Admin Dashboard
│   │   ├── login/             # Telegram Bot + Widget Login page
│   │   ├── profile/           # User Profile & My Requests
│   │   ├── requests/          # Create & Edit Help Request pages
│   │   ├── layout.tsx         # Root layout with i18n, ThemeProvider, Navbar, PWA
│   │   └── page.tsx           # Public Map & List Explorer
│   ├── components/
│   │   ├── admin/             # AdminShell + 10 dashboard sections
│   │   ├── layout/            # Navbar, LanguageSwitcher, ThemeToggle
│   │   ├── profile/           # ProfileClient
│   │   ├── public/            # OnboardingModal, UzbekistanMap, RequestDetailSheet, DonateModal, HomeExplorer
│   │   └── requests/          # RequestForm, LocationPickerMap
│   ├── i18n/request.ts        # next-intl cookie-based locale config
│   ├── lib/                   # auth.ts, telegram.ts, supabase/*, validations.ts, rate-limit.ts, utils.ts
│   └── types/database.ts      # TypeScript interfaces
└── .env.example               # Required environment variables
```

---

## 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Run `supabase/migrations/001_initial_schema.sql` to create all tables, indexes, triggers (3-request limit, auto-recalculate collected donations), RLS policies, and storage buckets (`request-media`, `receipts`).
4. Run `supabase/migrations/002_seed_data.sql` to insert default categories, site settings, initial super admin (`7420313359`), and sample requests across Uzbekistan.
5. Copy your Project URL, `anon` key, and `service_role` key from **Project Settings -> API**.

---

## 2. Telegram Bot Setup (@BotFather)

1. Open [@BotFather](https://t.me/BotFather) on Telegram and run `/newbot`.
2. Choose a name (e.g., `Yordam UZ`) and username (e.g., `yordam_uz_bot`).
3. Copy the **Bot Token** into `TELEGRAM_BOT_TOKEN` and username into `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`.
4. (Optional for Telegram Login Widget) Run `/setdomain` in `@BotFather` and set your production domain (e.g., `https://yordam.uz`).

---

## 3. Local Development

```bash
cp .env.example .env.local
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
# TELEGRAM_BOT_TOKEN, NEXT_PUBLIC_TELEGRAM_BOT_USERNAME, ADMIN_TELEGRAM_IDS, SESSION_SECRET

npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 4. Deploy to Vercel & Set Telegram Webhook

1. Push your repository to GitHub and import it into [Vercel](https://vercel.com).
2. Add all environment variables from `.env.example` in **Vercel Project Settings -> Environment Variables** (set `NEXT_PUBLIC_SITE_URL` to your `https://your-domain.vercel.app` URL).
3. Deploy the app.
4. Register the Telegram Bot webhook by opening this URL in your browser (replace `<BOT_TOKEN>`, `<YOUR_DOMAIN>`, and `<WEBHOOK_SECRET>`):

```text
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<YOUR_DOMAIN>/api/telegram/webhook&secret_token=<WEBHOOK_SECRET>
```

You should see `{"ok":true,"result":true,"description":"Webhook was set"}`.

5. Open your bot on Telegram, send `/start`, share your phone number, and tap the login button! If your Telegram ID is in `ADMIN_TELEGRAM_IDS` (e.g., `7420313359`), you will automatically have `super_admin` access to `/admin`.
