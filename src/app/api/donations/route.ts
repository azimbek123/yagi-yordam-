import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser } from '@/lib/auth';
import { createDonationSchema } from '@/lib/validations';
import { sanitizeText } from '@/lib/utils';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rl = checkRateLimit(`donate:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = createDonationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid donation data' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabase();
    const { data: reqRow } = await supabase
      .from('requests')
      .select('id, status')
      .eq('id', parsed.data.request_id)
      .maybeSingle();

    if (!reqRow || reqRow.status !== 'approved') {
      return NextResponse.json({ error: 'Help request not found or not active' }, { status: 404 });
    }

    const { data: donation, error } = await supabase
      .from('donations')
      .insert({
        request_id: parsed.data.request_id,
        donor_id: user?.id || null,
        donor_name: sanitizeText(parsed.data.donor_name || user?.name || 'Anonim'),
        amount: parsed.data.amount,
        receipt_url: parsed.data.receipt_url || null,
        note: parsed.data.note ? sanitizeText(parsed.data.note) : null,
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ donation }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit donation' }, { status: 500 });
  }
}

