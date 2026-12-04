import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, logAdminAction } from '@/lib/auth';
import { broadcastSchema } from '@/lib/validations';
import { broadcastTelegramMessage } from '@/lib/telegram';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = broadcastSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid message' }, { status: 400 });
    }

    const result = await broadcastTelegramMessage(parsed.data.message, parsed.data.target);

    await logAdminAction({
      admin_id: admin.id,
      action: 'telegram_broadcast',
      entity_type: 'broadcast',
      details: { target: parsed.data.target, ...result },
    });

    return NextResponse.json({ result });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

