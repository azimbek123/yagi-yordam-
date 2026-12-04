import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Bot, InlineKeyboard, Keyboard } from 'grammy';
import { createClient } from '@supabase/supabase-js';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));
loadEnvFile(path.resolve(process.cwd(), '.env'));

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

if (!botToken || !supabaseUrl || !supabaseKey) {
  console.error('Missing TELEGRAM_BOT_TOKEN, SUPABASE_URL, or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function getSuperAdminIds() {
  const raw = process.env.ADMIN_TELEGRAM_IDS || '7420313359';
  return raw
    .split(',')
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

async function resolveRole(telegramId, username) {
  if (getSuperAdminIds().includes(telegramId)) return 'super_admin';
  const safeUsername = username ? username.replace(/[^a-zA-Z0-9_]/g, '') : '';
  const { data } = await supabase
    .from('admins')
    .select('role')
    .or(`telegram_id.eq.${telegramId}${safeUsername ? `,username.eq.${safeUsername}` : ''}`)
    .maybeSingle();
  if (data?.role === 'super_admin') return 'super_admin';
  if (data?.role === 'admin') return 'admin';
  return 'user';
}

async function upsertUser({ telegram_id, name, username, phone }) {
  const role = await resolveRole(telegram_id, username);
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('telegram_id', telegram_id)
    .maybeSingle();

  if (existing) {
    const updateData = {
      name: name || existing.name,
      username: username ?? existing.username,
    };
    if (phone) updateData.phone = phone;
    if (role !== 'user' || existing.role !== 'user') {
      updateData.role = role !== 'user' ? role : existing.role;
    }
    await supabase.from('profiles').update(updateData).eq('id', existing.id);
    return;
  }

  await supabase.from('profiles').insert({
    telegram_id,
    name,
    username: username || null,
    phone: phone || null,
    role,
  });
}

async function createOneTimeLoginToken(telegramId) {
  const token = crypto.randomBytes(24).toString('hex');
  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await supabase.from('auth_tokens').insert({
    token,
    code,
    telegram_id: telegramId,
    expires_at: expiresAt,
  });

  return { token, code };
}

function buildLoginReply(loginUrl) {
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(loginUrl);
  if (isLocal) {
    return undefined;
  }
  return new InlineKeyboard().url('🌐 Saytga kirish / Login', loginUrl);
}

const bot = new Bot(botToken);

bot.command(['start', 'login'], async (ctx) => {
  const from = ctx.from;
  if (!from) return;

  const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'User';
  const { data: existing } = await supabase
    .from('profiles')
    .select('id, phone')
    .eq('telegram_id', from.id)
    .maybeSingle();

  if (existing?.phone) {
    await upsertUser({
      telegram_id: from.id,
      name: fullName,
      username: from.username,
      phone: existing.phone,
    });

    const { token, code } = await createOneTimeLoginToken(from.id);
    const loginUrl = `${siteUrl}/api/auth/telegram/token?token=${token}`;
    const kb = buildLoginReply(loginUrl);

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

  const contactKb = new Keyboard()
    .requestContact('📱 Telefon raqamni ulashish / Поделиться номером')
    .resized()
    .oneTime();

  await ctx.reply(
    `Assalomu alaykum, ${fullName}! 👋\n\n` +
    `🇺🇿 Ro'yxatdan o'tish va saytga kirish uchun telefon raqamingizni yuboring.\n` +
    `🇷🇺 Для регистрации и входа на сайт отправьте ваш номер телефона.\n` +
    `🇬🇧 Please share your phone number to register and log in.`,
    { reply_markup: contactKb }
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

  await upsertUser({
    telegram_id: from.id,
    name: fullName,
    username: from.username,
    phone,
  });

  const { token, code } = await createOneTimeLoginToken(from.id);
  const loginUrl = `${siteUrl}/api/auth/telegram/token?token=${token}`;
  const kb = buildLoginReply(loginUrl);

  await ctx.reply(
    `✅ Raqamingiz tasdiqlandi: <b>${phone}</b>\n\n` +
    `🔑 Bir martalik kirish kodi: <code>${code}</code>\n` +
    `Saytdagi kirish sahifasiga shu kodni kiriting (15 daqiqa amal qiladi).`,
    {
      parse_mode: 'HTML',
      ...(kb ? { reply_markup: kb } : {}),
    }
  );
});

await bot.api.deleteWebhook({ drop_pending_updates: false });
console.log('🤖 Telegram bot polling ishga tushdi (@' + (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bot') + ')...');
bot.start();

