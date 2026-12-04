import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin, logAdminAction } from '@/lib/auth';
import { siteSettingsSchema } from '@/lib/validations';

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = siteSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid settings' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from('site_settings')
      .update(parsed.data)
      .eq('id', 1)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await logAdminAction({
      admin_id: admin.id,
      action: 'settings_update',
      entity_type: 'site_settings',
      entity_id: '1',
      details: parsed.data,
    });

    return NextResponse.json({ settings: data });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

