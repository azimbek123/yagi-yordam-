import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin, logAdminAction } from '@/lib/auth';
import { sendTelegramNotification } from '@/lib/telegram';
import { formatUZS } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const supabase = createAdminSupabase();
    const status = req.nextUrl.searchParams.get('status');

    let query = supabase
      .from('donations')
      .select('*, request:requests(id, title, region, user_id)')
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ donations: data || [] });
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
    const { id, action } = body as { id: string; action: 'confirm' | 'reject' };

    if (!id || !['confirm', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    const status = action === 'confirm' ? 'confirmed' : 'rejected';

    const { data: donation, error } = await supabase
      .from('donations')
      .update({
        status,
        confirmed_by: admin.id,
        confirmed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*, request:requests(id, title, user_id)')
      .single();

    if (error || !donation) {
      return NextResponse.json({ error: error?.message || 'Not found' }, { status: 400 });
    }

    // Notify request owner when donation is confirmed
    if (action === 'confirm' && donation.request?.user_id) {
      const { data: owner } = await supabase
        .from('profiles')
        .select('id, telegram_id')
        .eq('id', donation.request.user_id)
        .maybeSingle();

      if (owner?.telegram_id) {
        const msg =
          `💚 Yangi ehson tasdiqlandi!\n\n` +
          `📌 <b>${donation.request.title}</b>\n` +
          `💰 Summa: <b>${formatUZS(donation.amount)}</b>\n` +
          `👤 Xayriyachi: ${donation.donor_name || 'Anonim'}`;

        await sendTelegramNotification(owner.telegram_id, msg);
        await supabase.from('notifications').insert({
          user_id: owner.id,
          type: 'donation_confirmed',
          title: 'New Donation Confirmed',
          message: msg.replace(/<[^>]+>/g, ''),
          metadata: { donation_id: donation.id, request_id: donation.request_id },
        });
      }
    }

    await logAdminAction({
      admin_id: admin.id,
      action: `donation_${action}`,
      entity_type: 'donation',
      entity_id: id,
      details: { amount: donation.amount, request_id: donation.request_id },
    });

    return NextResponse.json({ donation });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

