import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin, logAdminAction } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const supabase = createAdminSupabase();
    const search = req.nextUrl.searchParams.get('search')?.trim();

    let query = supabase
      .from('profiles')
      .select('*, requests!requests_user_id_fkey(id)')
      .order('created_at', { ascending: false });

    if (search) {
      const safeSearch = search.replace(/[,()]/g, ' ').trim();
      if (safeSearch) {
        query = query.or(`name.ilike.%${safeSearch}%,username.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`);
      }
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const users = (data || []).map((u: Record<string, unknown> & { requests?: { id: string }[] }) => ({
      ...u,
      request_count: u.requests?.length || 0,
      requests: undefined,
    }));

    return NextResponse.json({ users });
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
    const { id, is_blocked, role } = body;

    if (!id) return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    if (id === admin.id && is_blocked === true) {
      return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof is_blocked === 'boolean') updates.is_blocked = is_blocked;
    if (role && ['user', 'admin', 'super_admin'].includes(role)) {
      if (admin.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only super_admin can change roles' }, { status: 403 });
      }
      updates.role = role;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid updates provided' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    if (admin.role !== 'super_admin') {
      const { data: targetUser } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', id)
        .maybeSingle();
      if (targetUser?.role === 'super_admin') {
        return NextResponse.json({ error: 'Cannot modify a super_admin' }, { status: 403 });
      }
    }
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await logAdminAction({
      admin_id: admin.id,
      action: 'user_update',
      entity_type: 'profile',
      entity_id: id,
      details: updates,
    });

    return NextResponse.json({ user: data });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

