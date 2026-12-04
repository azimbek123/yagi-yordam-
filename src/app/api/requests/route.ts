import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { createRequestSchema } from '@/lib/validations';
import { sanitizeText } from '@/lib/utils';
import { checkRateLimit } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  try {
    const supabase = createAdminSupabase();
    const { searchParams } = req.nextUrl;
    const category = searchParams.get('category');
    const region = searchParams.get('region');
    const urgency = searchParams.get('urgency');
    const search = searchParams.get('search')?.trim();
    const mine = searchParams.get('mine') === 'true';

    let query = supabase
      .from('requests')
      .select('*, category:categories(*), images:request_images(*)')
      .order('created_at', { ascending: false });

    if (mine) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      query = query.eq('user_id', user.id);
    } else {
      query = query.eq('status', 'approved');
    }

    if (category && category !== 'all') {
      query = query.eq('category_id', category);
    }
    if (region && region !== 'all') {
      query = query.eq('region', region);
    }
    if (urgency && urgency !== 'all') {
      query = query.eq('urgency', urgency);
    }
    if (search) {
      const safeSearch = search.replace(/[,()]/g, ' ').trim();
      if (safeSearch) {
        query = query.or(`title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%,address.ilike.%${safeSearch}%`);
      }
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ requests: data || [] });
  } catch {
    return NextResponse.json({ error: 'Failed to load requests' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const rl = checkRateLimit(`create-req:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation error' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabase();

    // Check max requests limit for non-admins
    if (user.role === 'user') {
      const { data: settings } = await supabase
        .from('site_settings')
        .select('max_requests_per_user')
        .eq('id', 1)
        .maybeSingle();
      const maxLimit = settings?.max_requests_per_user ?? 3;

      const { count } = await supabase
        .from('requests')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id);

      if ((count ?? 0) >= maxLimit) {
        return NextResponse.json(
          { error: `Request limit reached (${count}/${maxLimit})` },
          { status: 400 }
        );
      }
    }

    const { photos, proofs, instagram_url, telegram_url, other_url, ...reqData } = parsed.data;
    const isAdminUser = user.role === 'admin' || user.role === 'super_admin';

    const baseInsert = {
      user_id: user.id,
      category_id: reqData.category_id,
      title: sanitizeText(reqData.title),
      description: sanitizeText(reqData.description),
      region: sanitizeText(reqData.region),
      address: sanitizeText(reqData.address),
      lat: reqData.lat,
      lng: reqData.lng,
      phone: reqData.phone,
      bank_card: reqData.bank_card,
      amount_needed: reqData.amount_needed,
      urgency: reqData.urgency,
      status: isAdminUser ? 'approved' : 'pending',
      is_verified: isAdminUser,
    };

    const withLinks = {
      ...baseInsert,
      ...(instagram_url ? { instagram_url: instagram_url.trim() } : {}),
      ...(telegram_url ? { telegram_url: telegram_url.trim() } : {}),
      ...(other_url ? { other_url: other_url.trim() } : {}),
    };

    let { data: created, error } = await supabase
      .from('requests')
      .insert(withLinks)
      .select('*')
      .single();

    if (error && /column|schema cache/i.test(error.message)) {
      const retry = await supabase
        .from('requests')
        .insert(baseInsert)
        .select('*')
        .single();
      created = retry.data;
      error = retry.error;
    }

    if (error || !created) {
      return NextResponse.json({ error: error?.message || 'Failed to create request' }, { status: 400 });
    }

    // Insert photos and proofs
    const imageRows = [
      ...photos.map((url, i) => ({
        request_id: created.id,
        url,
        type: 'photo' as const,
        sort_order: i,
      })),
      ...proofs.map((url, i) => ({
        request_id: created.id,
        url,
        type: 'proof' as const,
        sort_order: i,
      })),
    ];

    if (imageRows.length > 0) {
      await supabase.from('request_images').insert(imageRows);
    }

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

