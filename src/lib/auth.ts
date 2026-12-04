import crypto from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { SESSION_COOKIE_NAME } from '@/lib/constants';
import type { Profile, SessionPayload, UserRole } from '@/types/database';

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'fallback-dev-secret-change-me-in-production-32chars';
  return new TextEncoder().encode(secret);
}

export function getSuperAdminTelegramIds(): number[] {
  const raw = process.env.ADMIN_TELEGRAM_IDS || '7420313359';
  return raw
    .split(',')
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

export interface TelegramWidgetData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

/**
 * Verifies Telegram Login Widget data authenticity using HMAC-SHA256.
 * See: https://core.telegram.org/widgets/login#checking-authorization
 */
export function verifyTelegramWidgetHash(data: TelegramWidgetData): boolean {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return false;

  // Reject auth data older than 24 hours
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - data.auth_date > 86400) return false;

  const { hash, ...rest } = data;
  const checkString = Object.keys(rest)
    .sort()
    .filter((k) => rest[k as keyof typeof rest] !== undefined && rest[k as keyof typeof rest] !== null)
    .map((k) => `${k}=${rest[k as keyof typeof rest]}`)
    .join('\n');

  const secretKey = crypto.createHash('sha256').update(botToken).digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(checkString)
    .digest('hex');

  const computedBuf = Buffer.from(computedHash, 'utf8');
  const hashBuf = Buffer.from(String(hash), 'utf8');
  if (computedBuf.length !== hashBuf.length) return false;

  return crypto.timingSafeEqual(computedBuf, hashBuf);
}

/**
 * Resolves the effective role for a Telegram user, automatically promoting ADMIN_TELEGRAM_IDS.
 */
export async function resolveUserRole(telegramId: number, username?: string | null): Promise<UserRole> {
  if (getSuperAdminTelegramIds().includes(telegramId)) {
    return 'super_admin';
  }

  const supabase = createAdminSupabase();
  const safeUsername = username ? username.replace(/[^a-zA-Z0-9_]/g, '') : '';
  const { data: adminRow } = await supabase
    .from('admins')
    .select('role')
    .or(`telegram_id.eq.${telegramId}${safeUsername ? `,username.eq.${safeUsername}` : ''}`)
    .maybeSingle();

  if (adminRow?.role === 'super_admin') return 'super_admin';
  if (adminRow?.role === 'admin') return 'admin';
  return 'user';
}

/**
 * Creates or updates a user profile by telegram_id and returns the Profile.
 */
export async function upsertTelegramUser(params: {
  telegram_id: number;
  name: string;
  username?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
}): Promise<Profile> {
  const supabase = createAdminSupabase();
  const role = await resolveUserRole(params.telegram_id, params.username);

  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('telegram_id', params.telegram_id)
    .maybeSingle();

  if (existing) {
    const updateData: Record<string, unknown> = {
      name: params.name || existing.name,
      username: params.username ?? existing.username,
      avatar_url: params.avatar_url ?? existing.avatar_url,
    };
    if (params.phone) updateData.phone = params.phone;
    if (role !== 'user' || existing.role !== 'user') {
      // Ensure super_admin from env is always super_admin
      updateData.role = role !== 'user' ? role : existing.role;
    }

    const { data: updated, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', existing.id)
      .select('*')
      .single();

    if (error || !updated) throw new Error(error?.message || 'Failed to update profile');
    return updated as Profile;
  }

  const { data: created, error } = await supabase
    .from('profiles')
    .insert({
      telegram_id: params.telegram_id,
      name: params.name,
      username: params.username || null,
      phone: params.phone || null,
      avatar_url: params.avatar_url || null,
      role,
    })
    .select('*')
    .single();

  if (error || !created) throw new Error(error?.message || 'Failed to create profile');
  return created as Profile;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(profile: Profile): Promise<void> {
  const token = await signSessionToken({
    sub: profile.id,
    telegram_id: profile.telegram_id,
    role: profile.role,
    name: profile.name,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<Profile | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload?.sub) return null;

    const supabase = createAdminSupabase();
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', payload.sub)
      .maybeSingle();

    if (!profile || profile.is_blocked) return null;
    return profile as Profile;
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export async function requireAdmin(): Promise<Profile> {
  const user = await requireAuth();
  if (user.role !== 'admin' && user.role !== 'super_admin') {
    throw new Error('FORBIDDEN');
  }
  return user;
}

export async function requireSuperAdmin(): Promise<Profile> {
  const user = await requireAuth();
  if (user.role !== 'super_admin') {
    throw new Error('FORBIDDEN');
  }
  return user;
}

export async function logAdminAction(params: {
  admin_id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const supabase = createAdminSupabase();
    await supabase.from('audit_logs').insert({
      admin_id: params.admin_id,
      action: params.action,
      entity_type: params.entity_type,
      entity_id: params.entity_id ?? null,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

