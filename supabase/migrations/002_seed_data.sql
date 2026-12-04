-- ============================================================================
-- Yordam - Seed Data (Categories, Initial Super Admin, Sample Requests across Uzbekistan)
-- ============================================================================

-- 1. Site Settings
INSERT INTO public.site_settings (
  id, site_name, default_language, enabled_languages, max_requests_per_user,
  announcement_uz, announcement_ru, announcement_en, announcement_active
) VALUES (
  1,
  'Yordam',
  'uz',
  ARRAY['uz', 'ru', 'en'],
  3,
  'Yordam platformasiga xush kelibsiz! Har bir ehson — bir insonning umidi.',
  'Добро пожаловать на платформу Yordam! Каждое пожертвование — это надежда.',
  'Welcome to Yordam! Every donation brings hope to someone in need.',
  FALSE
) ON CONFLICT (id) DO NOTHING;

-- 2. Categories
INSERT INTO public.categories (id, slug, name_uz, name_ru, name_en, icon, color, sort_order, is_active) VALUES
  ('11111111-1111-1111-1111-111111111101', 'seriously-ill', 'Og''ir bemorlar', 'Тяжелобольные', 'Seriously ill', 'heart-pulse', '#ef4444', 1, TRUE),
  ('11111111-1111-1111-1111-111111111102', 'fire-victims', 'Yong''in / Uy kuygan', 'Пожар / Сгорел дом', 'Fire / House burned', 'flame', '#f97316', 2, TRUE),
  ('11111111-1111-1111-1111-111111111103', 'financial-hardship', 'Moddiy yordam', 'Финансовая помощь', 'Financial hardship', 'wallet', '#3b82f6', 3, TRUE),
  ('11111111-1111-1111-1111-111111111104', 'orphans-elderly', 'Yetimlar va keksalar', 'Сироты и пожилые', 'Orphans & Elderly', 'users', '#a855f7', 4, TRUE),
  ('11111111-1111-1111-1111-111111111105', 'education', 'Ta''lim va o''qish', 'Образование', 'Education', 'graduation-cap', '#10b981', 5, TRUE),
  ('11111111-1111-1111-1111-111111111106', 'other', 'Boshqa yordam', 'Другая помощь', 'Other', 'hand-heart', '#6366f1', 6, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 3. Initial Super Admin & Demo Profiles
INSERT INTO public.profiles (id, telegram_id, name, username, phone, role, language) VALUES
  ('22222222-2222-2222-2222-222222222201', 7420313359, 'Super Admin', 'admin_yordam', '+998901234567', 'super_admin', 'uz'),
  ('22222222-2222-2222-2222-222222222202', 1000000001, 'Aziza Karimova', 'aziza_k', '+998901112233', 'user', 'uz'),
  ('22222222-2222-2222-2222-222222222203', 1000000002, 'Sardorbek Alimov', 'sardor_a', '+998935556677', 'user', 'uz'),
  ('22222222-2222-2222-2222-222222222204', 1000000003, 'Dilnoza Tursunova', 'dilnoza_t', '+998947778899', 'user', 'ru')
ON CONFLICT (telegram_id) DO NOTHING;

INSERT INTO public.admins (telegram_id, username, role) VALUES
  (7420313359, 'admin_yordam', 'super_admin')
ON CONFLICT (telegram_id) DO NOTHING;

-- 4. Sample Approved Help Requests across Uzbekistan
INSERT INTO public.requests (
  id, user_id, category_id, title, description, region, address, lat, lng,
  phone, bank_card, amount_needed, amount_collected, urgency, status, is_verified, reviewed_by, reviewed_at
) VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111101',
    '6 yoshli Jasurbekning yurak operatsiyasi uchun yordam',
    'Jasurbek tug''ma yurak nuqsoni bilan tug''ilgan. Shifokorlar shoshilinch operatsiya zarurligini aytishdi. Oila yolg''iz ona tarbiyasida, barcha hujjatlar va tibbiy xulosalar ilova qilingan.',
    'Tashkent',
    'Chilonzor tumani, 9-kvartal, 14-uy',
    41.2858, 69.2036,
    '+998901112233', '8600 1204 5588 9911',
    45000000, 18500000, 'critical', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '3 days'
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111102',
    'Samarqandda yong''indan zarar ko''rgan oila uyini tiklash',
    'Elektr simlaridagi qisqa tutashuv oqibatida 4 farzandli oilaning uyi tomi va 2 xonasi yonib ketdi. Qish oldidan tomni yopish va zarur jihozlar uchun yordam kerak.',
    'Samarkand',
    'Samarqand shahri, Bog''ishamol MFY, 22-uy',
    39.6542, 66.9597,
    '+998935556677', '9860 0401 3322 7744',
    60000000, 24000000, 'high', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '5 days'
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111103',
    'Farg''onada yolg''iz ona va 3 farzand uchun oziq-ovqat va qishki kiyim',
    'Turmush o''rtog''ini yo''qotgan ona vaqtincha ishsiz qolgan. Bolalar maktabga borishi uchun issiq kiyim, darsliklar va oziq-ovqat mahsulotlari zarur.',
    'Fergana',
    'Farg''ona shahri, Mustaqillik ko''chasi, 45',
    40.3864, 71.7864,
    '+998947778899', '8600 3129 4455 6677',
    8000000, 5200000, 'medium', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '2 days'
  ),
  (
    '33333333-3333-3333-3333-333333333304',
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111104',
    'Buxoroda yolg''iz keksa buvi uchun dori-darmon va nogironlar aravachasi',
    '78 yoshli Xalima buvi yolg''iz yashaydi. Yurishda qiynaladi, elektr nogironlar aravachasi va doimiy dori-darmonlar uchun ko''mak so''raymiz.',
    'Bukhara',
    'Buxoro shahri, Somoniylar ko''chasi, 8',
    39.7747, 64.4286,
    '+998914445566', '9860 1201 8899 0011',
    12000000, 9100000, 'high', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '4 days'
  ),
  (
    '33333333-3333-3333-3333-333333333305',
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111105',
    'Nukuslik iqtidorli talaba qizning kontrakt to''lovi',
    'Kam ta''minlangan oiladan bo''lgan Madina tibbiyot institutiga kirdi. Birinchi yillik kontrakt to''lovini to''lashda yordam zarur.',
    'Karakalpakstan',
    'Nukus shahri, Doslik guzari, 19',
    42.4619, 59.6166,
    '+998972223344', '8600 4904 1122 3344',
    11500000, 4500000, 'medium', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '1 day'
  ),
  (
    '33333333-3333-3333-3333-333333333306',
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111101',
    'Andijonda buyrak ko''chirib o''tkazish amaliyoti uchun yordam',
    '34 yoshli Otabek surunkali buyrak yetishmovchiligidan aziyat chekmoqda. Donor topilgan, operatsiya xarajatlari uchun mablag'' yig''ilmoqda.',
    'Andijan',
    'Andijon shahri, Bobur shoh ko''chasi, 67',
    40.7821, 72.3442,
    '+998905551122', '9860 0901 5566 7788',
    85000000, 31000000, 'critical', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '6 days'
  ),
  (
    '33333333-3333-3333-3333-333333333307',
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111103',
    'Xorazmda tikuv mashinasi olib berish orqali oilani qo''llab-quvvatlash',
    'Ikki nafar nogironligi bor farzandini tarbiyalayotgan ona uyda tikuvchilik qilib daromad topmoqchi. 2 ta tikuv mashinasi uchun yordam kerak.',
    'Khorezm',
    'Urganch shahri, Al-Xorazmiy ko''chasi, 31',
    41.5500, 60.6333,
    '+998993334455', '8600 1309 7788 9900',
    7500000, 6000000, 'low', 'approved', TRUE,
    '22222222-2222-2222-2222-222222222201', NOW() - INTERVAL '2 days'
  ),
  (
    '33333333-3333-3333-3333-333333333308',
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111102',
    'Namanganda omborxona va tom yong''inidan keyingi tiklash',
    'Kuchli shamol va yong''in sababli oilaning uy tomi shikastlangan. Qurilish materiallari uchun ko''mak so''ralmoqda.',
    'Namangan',
    'Namangan shahri, Chorsu MFY, 12',
    40.9983, 71.6726,
    '+998937771122', '9860 0301 2233 4455',
    25000000, 0, 'high', 'pending', FALSE,
    NULL, NULL
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Sample Photos for Requests (Unsplash charity/community/medical placeholders)
INSERT INTO public.request_images (request_id, url, type, sort_order) VALUES
  ('33333333-3333-3333-3333-333333333301', 'https://images.unsplash.com/photo-1584515933487-779824d29309?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333302', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333303', 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333304', 'https://images.unsplash.com/photo-1516307365426-bea591f05011?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333305', 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333306', 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&q=80', 'photo', 0),
  ('33333333-3333-3333-3333-333333333307', 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80', 'photo', 0)
ON CONFLICT DO NOTHING;

