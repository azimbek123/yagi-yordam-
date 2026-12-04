import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { updateRequestSchema } from '@/lib/validations';
import { sanitizeText } from '@/lib/utils';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = createAdminSupabase();
  const user = await getCurrentUser();

  const { data: request, error } = await supabase
    .from('requests')
    .select('*, category:categories(*), images:request_images(*)')
    .eq('id', id)
    .maybeSingle();

  if (error || !request) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const isOwnerOrAdmin =
    user && (user.id === request.user_id || user.role === 'admin' || user.role === 'super_admin');

  if (request.status !== 'approved' && !isOwnerOrAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({ request });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = createAdminSupabase();

    const { data: existing } = await supabase
      .from('requests')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const isAdmin = user.role === 'admin' || user.role === 'super_admin';
    if (existing.user_id !== user.id && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }

    const { photos, proofs, ...fields } = parsed.data;
    const updates: Record<string, unknown> = {};
    if (fields.title !== undefined) updates.title = sanitizeText(fields.title);
    if (fields.description !== undefined) updates.description = sanitizeText(fields.description);
    if (fields.category_id !== undefined) updates.category_id = fields.category_id;
    if (fields.region !== undefined) updates.region = sanitizeText(fields.region);
    if (fields.address !== undefined) updates.address = sanitizeText(fields.address);
    if (fields.lat !== undefined) updates.lat = fields.lat;
    if (fields.lng !== undefined) updates.lng = fields.lng;
    if (fields.phone !== undefined) updates.phone = fields.phone;
    if (fields.bank_card !== undefined) updates.bank_card = fields.bank_card;
    if (fields.amount_needed !== undefined) updates.amount_needed = fields.amount_needed;
    if (fields.urgency !== undefined) updates.urgency = fields.urgency;
    if (fields.instagram_url !== undefined) updates.instagram_url = fields.instagram_url?.trim() || null;
    if (fields.telegram_url !== undefined) updates.telegram_url = fields.telegram_url?.trim() || null;
    if (fields.other_url !== undefined) updates.other_url = fields.other_url?.trim() || null;

    // If a regular user edits an existing request, return it to pending for re-review
    if (!isAdmin) {
      updates.status = 'pending';
      updates.rejection_reason = null;
    }

    let updated = existing;
    if (Object.keys(updates).length > 0) {
      const { data, error } = await supabase
        .from('requests')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      updated = data;
    }

    if (photos || proofs) {
      if (photos) {
        await supabase.from('request_images').delete().eq('request_id', id).eq('type', 'photo');
        if (photos.length > 0) {
          await supabase.from('request_images').insert(
            photos.map((url, i) => ({ request_id: id, url, type: 'photo', sort_order: i }))
          );
        }
      }
      if (proofs) {
        await supabase.from('request_images').delete().eq('request_id', id).eq('type', 'proof');
        if (proofs.length > 0) {
          await supabase.from('request_images').insert(
            proofs.map((url, i) => ({ request_id: id, url, type: 'proof', sort_order: i }))
          );
        }
      }
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const supabase = createAdminSupabase();

    const { data: existing } = await supabase
      .from('requests')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const isAdmin = user.role === 'admin' || user.role === 'super_admin';
    if (existing.user_id !== user.id && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { error } = await supabase.from('requests').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

