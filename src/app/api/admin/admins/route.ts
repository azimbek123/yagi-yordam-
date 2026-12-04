import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin, requireSuperAdmin, logAdminAction } from '@/lib/auth';

export async function GET() {
  try {
    await requireAdmin();
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ admins: data || [] });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const superAdmin = await requireSuperAdmin();
    const body = await req.json();
    const telegramId = body.telegram_id ? Number(body.telegram_id) : null;
    const username = body.username ? String(body.username).replace(/^@/, '').trim() : null;
    const role = body.role === 'super_admin' ? 'super_admin' : 'admin';

    if (!telegramId && !username) {
      return NextResponse.json({ error: 'Telegram ID or username is required' }, { status: 400 });
    }

    const supabase = createAdminSupabase();

    // Try to find matching profile to resolve telegram_id if only username was given
    let resolvedTgId = telegramId;
    if (!resolvedTgId && username) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('telegram_id')
        .ilike('username', username)
        .maybeSingle();
      if (prof?.telegram_id) {
        resolvedTgId = prof.telegram_id;
      }
    }

    if (!resolvedTgId) {
      return NextResponse.json(
        { error: 'Telegram ID is required if user has not logged in yet' },
        { status: 400 }
      );
    }

    const { data: inserted, error } = await supabase
      .from('admins')
      .upsert(
        {
          telegram_id: resolvedTgId,
          username,
          role,
          added_by: superAdmin.id,
        },
        { onConflict: 'telegram_id' }
      )
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    // Sync profile role if profile exists
    await supabase
      .from('profiles')
      .update({ role })
      .eq('telegram_id', resolvedTgId);

    await logAdminAction({
      admin_id: superAdmin.id,
      action: 'admin_add',
      entity_type: 'admin',
      entity_id: inserted.id,
      details: { telegram_id: resolvedTgId, username, role },
    });

    return NextResponse.json({ admin: inserted }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const superAdmin = await requireSuperAdmin();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Admin ID required' }, { status: 400 });

    const supabase = createAdminSupabase();
    const { data: target } = await supabase
      .from('admins')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const { error } = await supabase.from('admins').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase
      .from('profiles')
      .update({ role: 'user' })
      .eq('telegram_id', target.telegram_id);

    await logAdminAction({
      admin_id: superAdmin.id,
      action: 'admin_remove',
      entity_type: 'admin',
      entity_id: id,
      details: { telegram_id: target.telegram_id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

