import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { notifyNearbyUsers } from '@/lib/telegram';
import { sanitizeText } from '@/lib/utils';

const createCalloutSchema = z.object({
  title: z.string().min(4).max(120),
  reason: z.string().min(10).max(1000),
  region: z.string().min(2).max(80),
  address: z.string().min(4).max(250),
  lat: z.number().min(36).max(46),
  lng: z.number().min(55).max(74),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  event_time: z.string().min(3).max(20),
});

export async function GET() {
  try {
    const supabase = createAdminSupabase();
    const user = await getCurrentUser();
    const today = new Date().toISOString().slice(0, 10);

    const { data: callouts, error } = await supabase
      .from('city_callouts')
      .select('*, creator:profiles!city_callouts_user_id_fkey(id, name, username)')
      .gte('event_date', today)
      .order('event_date', { ascending: true });

    if (error) {
      return NextResponse.json({ callouts: [], joinedIds: [], usedThisMonth: 0, maxPerMonth: 2 });
    }

    let joinedIds: string[] = [];
    let usedThisMonth = 0;

    if (user) {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const [{ data: parts }, { count }] = await Promise.all([
        supabase.from('callout_participants').select('callout_id').eq('user_id', user.id),
        supabase
          .from('city_callouts')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('created_at', monthStart.toISOString()),
      ]);

      joinedIds = (parts || []).map((p: { callout_id: string }) => p.callout_id);
      usedThisMonth = count ?? 0;
    }

    return NextResponse.json({
      callouts: callouts || [],
      joinedIds,
      usedThisMonth,
      maxPerMonth: 2,
    });
  } catch {
    return NextResponse.json({ callouts: [], joinedIds: [], usedThisMonth: 0, maxPerMonth: 2 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = createCalloutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid callout data' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabase();

    // Enforce max 2 callouts per calendar month for regular users
    if (user.role === 'user') {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const { count } = await supabase
        .from('city_callouts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', monthStart.toISOString());

      if ((count ?? 0) >= 2) {
        return NextResponse.json(
          { error: '1 oyda ko‘pi bilan 2 marta shaharga chaqirish mumkin (2/2).' },
          { status: 400 }
        );
      }
    }

    const { data: created, error } = await supabase
      .from('city_callouts')
      .insert({
        user_id: user.id,
        title: sanitizeText(parsed.data.title),
        reason: sanitizeText(parsed.data.reason),
        region: sanitizeText(parsed.data.region),
        address: sanitizeText(parsed.data.address),
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        event_date: parsed.data.event_date,
        event_time: sanitizeText(parsed.data.event_time),
        participants_count: 1,
      })
      .select('*')
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || 'Failed to create callout' }, { status: 500 });
    }

    await supabase
      .from('callout_participants')
      .insert({ callout_id: created.id, user_id: user.id });

    // Notify nearby users via Telegram Bot
    await notifyNearbyUsers({
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      region: parsed.data.region,
      excludeUserId: user.id,
      message:
        `📣 <b>Yaqin atrofda Shaharga chaqiruv / Hashar!</b>\n\n` +
        `🤝 <b>${created.title}</b>\n` +
        `📅 Sana: ${created.event_date} | ⏰ Vaqt: ${created.event_time}\n` +
        `📍 Manzil: ${created.region}, ${created.address}\n` +
        `💬 Nega: ${created.reason}`,
    });

    return NextResponse.json({ callout: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { callout_id, action } = (await req.json()) as {
      callout_id: string;
      action: 'join' | 'leave';
    };
    if (!callout_id) {
      return NextResponse.json({ error: 'Callout ID required' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    if (action === 'leave') {
      await supabase
        .from('callout_participants')
        .delete()
        .eq('callout_id', callout_id)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('callout_participants')
        .upsert({ callout_id, user_id: user.id }, { onConflict: 'callout_id,user_id' });
    }

    const { count } = await supabase
      .from('callout_participants')
      .select('id', { count: 'exact', head: true })
      .eq('callout_id', callout_id);

    await supabase
      .from('city_callouts')
      .update({ participants_count: count ?? 1 })
      .eq('id', callout_id);

    return NextResponse.json({ participants_count: count ?? 1 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

