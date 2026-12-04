import { NextRequest, NextResponse } from 'next/server';
import {
  verifyTelegramWidgetHash,
  upsertTelegramUser,
  setSessionCookie,
  type TelegramWidgetData,
} from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rl = checkRateLimit(`tg-widget:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const data = (await req.json()) as TelegramWidgetData;
    if (!data?.id || !data?.hash || !data?.auth_date) {
      return NextResponse.json({ error: 'Missing Telegram auth fields' }, { status: 400 });
    }

    const isValid = verifyTelegramWidgetHash(data);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid Telegram signature' }, { status: 401 });
    }

    const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ') || 'User';
    const profile = await upsertTelegramUser({
      telegram_id: data.id,
      name: fullName,
      username: data.username,
      avatar_url: data.photo_url,
    });

    if (profile.is_blocked) {
      return NextResponse.json({ error: 'Account is blocked' }, { status: 403 });
    }

    await setSessionCookie(profile);
    return NextResponse.json({ user: profile });
  } catch (err) {
    console.error('Telegram widget auth error:', err);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}

