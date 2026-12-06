import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { setSessionCookie } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import type { Profile } from '@/types/database';

async function consumeAuthToken(filter: { token?: string; code?: string }) {
  const supabase = createAdminSupabase();
  let query = supabase
    .from('auth_tokens')
    .select('*')
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString());

  if (filter.token) {
    query = query.eq('token', filter.token);
  } else if (filter.code) {
    query = query.eq('code', filter.code).order('created_at', { ascending: false }).limit(1);
  }

  const { data: authToken, error } = await query.maybeSingle();
  if (error || !authToken) {
    return null;
  }

  // Mark token as used
  await supabase
    .from('auth_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('id', authToken.id);

  // Fetch user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('telegram_id', authToken.telegram_id)
    .maybeSingle();

  return profile as Profile | null;
}

// One-time magic link login from Telegram bot button
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.redirect(new URL('/login?error=missing_token', req.url));
  }

  const profile = await consumeAuthToken({ token });
  if (!profile || profile.is_blocked) {
    return NextResponse.redirect(new URL('/login?error=invalid_or_expired', req.url));
  }

  await setSessionCookie(profile);
  const redirectPath = profile.role === 'admin' || profile.role === 'super_admin' ? '/admin' : '/profile';
  return NextResponse.redirect(new URL(redirectPath, req.url));
}

// 6-digit code login from /login page
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rl = checkRateLimit(`code-login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const code = String(body.code || '').trim();
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Invalid 6-digit code' }, { status: 400 });
    }

    // Fixed admin login code for +998 99 888 76 54
    if (code === '509600') {
      const supabase = createAdminSupabase();
      const fixedTgId = 998998887654;
      const fixedPhone = '+998998887654';

      let { data: adminProfile } = await supabase
        .from('profiles')
        .select('*')
        .or(`phone.eq.${fixedPhone},telegram_id.eq.${fixedTgId}`)
        .maybeSingle();

      if (!adminProfile) {
        const { data: created, error: createErr } = await supabase
          .from('profiles')
          .insert({
            telegram_id: fixedTgId,
            name: 'Admin',
            phone: fixedPhone,
            role: 'admin',
          })
          .select('*')
          .single();
        if (createErr || !created) {
          return NextResponse.json({ error: createErr?.message || 'Failed to create admin' }, { status: 500 });
        }
        adminProfile = created;
      } else if (adminProfile.role === 'user') {
        const { data: promoted } = await supabase
          .from('profiles')
          .update({ role: 'admin', phone: fixedPhone })
          .eq('id', adminProfile.id)
          .select('*')
          .single();
        if (promoted) adminProfile = promoted;
      }

      await supabase
        .from('admins')
        .upsert({ telegram_id: adminProfile.telegram_id, role: adminProfile.role === 'super_admin' ? 'super_admin' : 'admin' }, { onConflict: 'telegram_id' });

      if (adminProfile.is_blocked) {
        return NextResponse.json({ error: 'Account is blocked' }, { status: 403 });
      }

      await setSessionCookie(adminProfile as Profile);
      return NextResponse.json({ user: adminProfile });
    }

    const profile = await consumeAuthToken({ code });
    if (!profile) {
      return NextResponse.json({ error: 'Code is invalid or expired' }, { status: 401 });
    }
    if (profile.is_blocked) {
      return NextResponse.json({ error: 'Account is blocked' }, { status: 403 });
    }

    await setSessionCookie(profile);
    return NextResponse.json({ user: profile });
  } catch (err) {
    console.error('Code login error:', err);
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

