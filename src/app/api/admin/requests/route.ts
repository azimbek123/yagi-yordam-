import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin, logAdminAction } from '@/lib/auth';
import { sendTelegramNotification, notifyNearbyUsers } from '@/lib/telegram';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const supabase = createAdminSupabase();
    const { searchParams } = req.nextUrl;
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    let query = supabase
      .from('requests')
      .select('*, category:categories(*), images:request_images(*), profile:profiles!requests_user_id_fkey(id, name, username, telegram_id, phone)')
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }
    if (search) {
      const safeSearch = search.replace(/[,()]/g, ' ').trim();
      if (safeSearch) {
        query = query.or(`title.ilike.%${safeSearch}%,region.ilike.%${safeSearch}%,address.ilike.%${safeSearch}%`);
      }
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ requests: data || [] });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids) ? body.ids : body.id ? [body.id] : [];
    const action: 'approve' | 'reject' | 'update' = body.action;

    if (ids.length === 0) {
      return NextResponse.json({ error: 'No request IDs provided' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    const updates: Record<string, unknown> = {};

    if (action === 'approve') {
      updates.status = 'approved';
      updates.is_verified = true;
      updates.rejection_reason = null;
      updates.reviewed_by = admin.id;
      updates.reviewed_at = new Date().toISOString();
    } else if (action === 'reject') {
      updates.status = 'rejected';
      updates.is_verified = false;
      updates.rejection_reason = body.reason || 'Maʼlumotlar yetarli emas';
      updates.reviewed_by = admin.id;
      updates.reviewed_at = new Date().toISOString();
    } else if (action === 'update') {
      if (body.lat !== undefined) updates.lat = Number(body.lat);
      if (body.lng !== undefined) updates.lng = Number(body.lng);
      if (body.address !== undefined) updates.address = String(body.address);
      if (body.title !== undefined) updates.title = String(body.title);
      if (body.region !== undefined) updates.region = String(body.region);
      if (body.urgency !== undefined) updates.urgency = String(body.urgency);
      if (body.is_verified !== undefined) updates.is_verified = Boolean(body.is_verified);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Invalid action or no updates provided' }, { status: 400 });
    }

    const { data: updatedRows, error } = await supabase
      .from('requests')
      .update(updates)
      .in('id', ids)
      .select('id, title, user_id, status, rejection_reason, region, lat, lng');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Notify owners on approve/reject
    if ((action === 'approve' || action === 'reject') && updatedRows) {
      for (const r of updatedRows) {
        const { data: owner } = await supabase
          .from('profiles')
          .select('id, telegram_id')
          .eq('id', r.user_id)
          .maybeSingle();

        if (owner?.telegram_id) {
          const msg =
            action === 'approve'
              ? `✅ Sizning yordam so‘rovingiz tasdiqlandi va xaritada ko‘rsatildi!\n\n📌 <b>${r.title}</b>`
              : `❌ Sizning yordam so‘rovingiz rad etildi.\n\n📌 <b>${r.title}</b>\n💬 Sabab: ${r.rejection_reason}`;

          await sendTelegramNotification(owner.telegram_id, msg);
          await supabase.from('notifications').insert({
            user_id: owner.id,
            type: `request_${action}`,
            title: action === 'approve' ? 'Request Approved' : 'Request Rejected',
            message: msg.replace(/<[^>]+>/g, ''),
            metadata: { request_id: r.id },
          });
        }

        if (action === 'approve' && typeof r.lat === 'number' && typeof r.lng === 'number') {
          await notifyNearbyUsers({
            lat: r.lat,
            lng: r.lng,
            region: r.region,
            excludeUserId: r.user_id,
            message:
              `🆘 <b>Yaqin atrofda yangi yordam so‘rovi!</b>\n\n` +
              `📌 <b>${r.title}</b>\n` +
              `📍 Hudud: ${r.region}\n\n` +
              `Yordam berish uchun Yordam xaritasini oching.`,
          });
        }
      }
    }

    await logAdminAction({
      admin_id: admin.id,
      action: `request_${action}`,
      entity_type: 'request',
      entity_id: ids.join(','),
      details: { count: ids.length, reason: body.reason },
    });

    return NextResponse.json({ updated: updatedRows || [] });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

