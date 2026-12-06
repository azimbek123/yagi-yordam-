import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { updateProfileSchema } from '@/lib/validations';
import { sanitizeText } from '@/lib/utils';

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.name) updates.name = sanitizeText(parsed.data.name);
    if (parsed.data.phone) updates.phone = parsed.data.phone;
    if (parsed.data.language) updates.language = parsed.data.language;
    if (parsed.data.theme) updates.theme = parsed.data.theme;
    if (parsed.data.lat !== undefined) updates.lat = parsed.data.lat;
    if (parsed.data.lng !== undefined) updates.lng = parsed.data.lng;
    if (parsed.data.region !== undefined) updates.region = parsed.data.region;
    if (parsed.data.notify_nearby !== undefined) updates.notify_nearby = parsed.data.notify_nearby;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ user });
    }

    const supabase = createAdminSupabase();
    const { data: updated, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}

