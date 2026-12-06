import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser } from '@/lib/auth';
import { getKindnessRank } from '@/lib/utils';

export async function GET() {
  try {
    const supabase = createAdminSupabase();
    const currentUser = await getCurrentUser();

    const [{ data: profiles }, { data: donations }, { data: participations }] = await Promise.all([
      supabase.from('profiles').select('id, name, username').eq('is_blocked', false),
      supabase.from('donations').select('donor_id, donor_name, amount').eq('status', 'confirmed'),
      supabase.from('callout_participants').select('user_id'),
    ]);

    const deedsMap = new Map<string, { id: string; name: string; deeds: number; amount: number }>();

    for (const p of profiles || []) {
      deedsMap.set(p.id, { id: p.id, name: p.name, deeds: 0, amount: 0 });
    }

    for (const d of donations || []) {
      if (d.donor_id && deedsMap.has(d.donor_id)) {
        const entry = deedsMap.get(d.donor_id)!;
        entry.deeds += 1;
        entry.amount += Number(d.amount || 0);
      }
    }

    for (const part of participations || []) {
      if (part.user_id && deedsMap.has(part.user_id)) {
        deedsMap.get(part.user_id)!.deeds += 1;
      }
    }

    const leaders = Array.from(deedsMap.values())
      .filter((u) => u.deeds > 0)
      .sort((a, b) => b.deeds - a.deeds || b.amount - a.amount)
      .slice(0, 15)
      .map((u) => ({
        ...u,
        rank: getKindnessRank(u.deeds),
      }));

    let me: { deeds: number; amount: number; rank: ReturnType<typeof getKindnessRank> } | null = null;
    if (currentUser) {
      const entry = deedsMap.get(currentUser.id) || { deeds: 0, amount: 0 };
      me = {
        deeds: entry.deeds,
        amount: entry.amount,
        rank: getKindnessRank(entry.deeds),
      };
    }

    return NextResponse.json({ leaders, me });
  } catch {
    return NextResponse.json({ leaders: [], me: null });
  }
}

