import crypto from 'crypto';
import { Bot, InlineKeyboard, Keyboard } from 'grammy';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { upsertTelegramUser } from '@/lib/auth';
import { haversineDistanceKm } from '@/lib/utils';

let botInstance: Bot | null = null;

export function getTelegramBot(): Bot | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  if (!botInstance) {
    botInstance = new Bot(token);
    registerBotHandlers(botInstance);
  }
  return botInstance;
}

async function createOneTimeLoginToken(telegramId: number): Promise<{ token: string; code: string }> {
  const supabase = createAdminSupabase();
  const token = crypto.randomBytes(24).toString('hex');
  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes

  await supabase.from('auth_tokens').insert({
    token,
    code,
    telegram_id: telegramId,
    expires_at: expiresAt,
  });

  return { token, code };
}

function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000';
  return url.replace(/\/$/, '');
}

function isPublicHttpsUrl(url: string): boolean {
  return url.startsWith('https://') && !/^https:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
}

function registerBotHandlers(bot: Bot) {
  bot.command(['start', 'login'], async (ctx) => {
    const from = ctx.from;
    if (!from) return;

    const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'User';
    const supabase = createAdminSupabase();

    const { data: existing } = await supabase
      .from('profiles')
      .select('id, phone')
      .eq('telegram_id', from.id)
      .maybeSingle();

    if (existing?.phone) {
      // Ensure user info & role are up to date
      await upsertTelegramUser({
        telegram_id: from.id,
        name: fullName,
        username: from.username,
        phone: existing.phone,
      });

      const { token, code } = await createOneTimeLoginToken(from.id);
      const loginUrl = `${getSiteUrl()}/api/auth/telegram/token?token=${token}`;
      const kb = isPublicHttpsUrl(loginUrl)
        ? new InlineKeyboard().url('🌐 Saytga kirish / Login', loginUrl)
        : undefined;

      await ctx.reply(
        `Assalomu alaykum, ${fullName}!\n\n` +
          `✅ Saytga kirish uchun bir martalik kod (15 daqiqa amal qiladi):\n` +
          `🔑 Kod: <code>${code}</code>\n\n` +
          `🇷🇺 Одноразовый код для входа: <code>${code}</code>\n` +
          `🇬🇧 Your one-time login code: <code>${code}</code>`,
        {
          parse_mode: 'HTML',
          ...(kb ? { reply_markup: kb } : {}),
        }
      );
      return;
    }

    // Ask for phone number via contact button
    const contactKb = new Keyboard()
      .requestContact('📱 Telefon raqamni ulashish / Поделиться номером')
      .resized()
      .oneTime();

    await ctx.reply(
      `Assalomu alaykum, ${fullName}! 👋\n\n` +
        `🇺🇿 Ro'yxatdan o'tish va saytga kirish uchun telefon raqamingizni yuboring.\n` +
        `🇷🇺 Для регистрации и входа на сайт отправьте ваш номер телефона.\n` +
        `🇬🇧 Please share your phone number to register and log in.`,
      {
        reply_markup: contactKb,
      }
    );
  });

  bot.on('message:contact', async (ctx) => {
    const contact = ctx.message.contact;
    const from = ctx.from;
    if (!from || !contact) return;

    if (contact.user_id && contact.user_id !== from.id) {
      await ctx.reply('❌ Iltimos, faqat o‘zingizning telefon raqamingizni yuboring.');
      return;
    }

    const fullName =
      [from.first_name, from.last_name].filter(Boolean).join(' ') ||
      [contact.first_name, contact.last_name].filter(Boolean).join(' ') ||
      'User';

    const phone = contact.phone_number.startsWith('+')
      ? contact.phone_number
      : `+${contact.phone_number}`;

    await upsertTelegramUser({
      telegram_id: from.id,
      name: fullName,
      username: from.username,
      phone,
    });

    const { token, code } = await createOneTimeLoginToken(from.id);
    const loginUrl = `${getSiteUrl()}/api/auth/telegram/token?token=${token}`;
    const inlineKb = isPublicHttpsUrl(loginUrl)
      ? new InlineKeyboard().url('🌐 Saytga kirish / Login', loginUrl)
      : undefined;

    await ctx.reply(
      `✅ Raqamingiz tasdiqlandi: <b>${phone}</b>\n\n` +
        `🔑 Bir martalik kirish kodi: <code>${code}</code>\n` +
        `Saytdagi kirish sahifasiga shu kodni kiriting (15 daqiqa amal qiladi).`,
      {
        parse_mode: 'HTML',
        ...(inlineKb ? { reply_markup: inlineKb } : {}),
      }
    );
  });
}

export async function sendTelegramNotification(
  telegramId: number,
  message: string
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegramId,
        text: message,
        parse_mode: 'HTML',
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('Telegram notification error:', err);
    return false;
  }
}

export async function broadcastTelegramMessage(
  message: string,
  target: 'all' | 'uz' | 'ru' | 'en' = 'all'
): Promise<{ sent: number; failed: number }> {
  const supabase = createAdminSupabase();
  let query = supabase
    .from('profiles')
    .select('telegram_id')
    .eq('is_blocked', false);

  if (target !== 'all') {
    query = query.eq('language', target);
  }

  const { data: users } = await query;
  if (!users || users.length === 0) return { sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;

  // Send in small batches to respect Telegram 30 msg/sec limit
  for (let i = 0; i < users.length; i += 20) {
    const batch = users.slice(i, i + 20);
    const results = await Promise.all(
      batch.map((u: { telegram_id: number }) => sendTelegramNotification(u.telegram_id, message))
    );
    for (const ok of results) {
      if (ok) sent++;
      else failed++;
    }
    if (i + 20 < users.length) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  return { sent, failed };
}

export async function notifyNearbyUsers(params: {
  lat: number;
  lng: number;
  region: string;
  excludeUserId?: string;
  message: string;
}): Promise<number> {
  try {
    const supabase = createAdminSupabase();
    const { data: users, error } = await supabase
      .from('profiles')
      .select('id, telegram_id, lat, lng, region, notify_nearby')
      .eq('is_blocked', false);

    if (error || !users) return 0;

    let notified = 0;
    for (const u of users) {
      if (params.excludeUserId && u.id === params.excludeUserId) continue;
      if (u.notify_nearby === false) continue;

      const sameRegion =
        u.region && params.region && u.region.toLowerCase() === params.region.toLowerCase();
      const nearCoords =
        typeof u.lat === 'number' &&
        typeof u.lng === 'number' &&
        haversineDistanceKm(u.lat, u.lng, params.lat, params.lng) <= 35;

      if (sameRegion || nearCoords) {
        const ok = await sendTelegramNotification(u.telegram_id, params.message);
        if (ok) notified++;
      }
    }
    return notified;
  } catch {
    return 0;
  }
}

