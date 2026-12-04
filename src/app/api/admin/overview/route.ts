import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    await requireAdmin();
    const supabase = createAdminSupabase();

    const [
      { data: requests },
      { count: totalUsers },
      { data: donations },
      { data: categories },
      { data: auditLogs },
    ] = await Promise.all([
      supabase
        .from('requests')
        .select('id, title, status, region, category_id, amount_needed, amount_collected, urgency, created_at, category:categories(id, name_uz, name_ru, name_en, color)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('donations').select('id, amount, status, created_at'),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase
        .from('audit_logs')
        .select('*, admin:profiles(id, name, username)')
        .order('created_at', { ascending: false })
        .limit(12),
    ]);

    const reqList = requests || [];
    const donList = donations || [];

    const totalRequests = reqList.length;
    const pendingRequests = reqList.filter((r) => r.status === 'pending').length;
    const approvedRequests = reqList.filter((r) => r.status === 'approved').length;
    const rejectedRequests = reqList.filter((r) => r.status === 'rejected').length;

    const totalDonationsAmount = donList
      .filter((d) => d.status === 'confirmed')
      .reduce((sum, d) => sum + Number(d.amount || 0), 0);

    const pendingDonationsCount = donList.filter((d) => d.status === 'pending').length;

    // Group by category
    const byCategory = (categories || []).map((cat) => ({
      id: cat.id,
      name_uz: cat.name_uz,
      name_ru: cat.name_ru,
      name_en: cat.name_en,
      color: cat.color,
      count: reqList.filter((r) => r.category_id === cat.id).length,
    }));

    // Group by region
    const regionMap = new Map<string, number>();
    for (const r of reqList) {
      regionMap.set(r.region, (regionMap.get(r.region) || 0) + 1);
    }
    const byRegion = Array.from(regionMap.entries())
      .map(([region, count]) => ({ region, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Group by month (last 6 months)
    const monthMap = new Map<string, { requests: number; donations: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, { requests: 0, donations: 0 });
    }
    for (const r of reqList) {
      const key = String(r.created_at).slice(0, 7);
      if (monthMap.has(key)) {
        monthMap.get(key)!.requests += 1;
      }
    }
    for (const d of donList) {
      if (d.status !== 'confirmed') continue;
      const key = String(d.created_at).slice(0, 7);
      if (monthMap.has(key)) {
        monthMap.get(key)!.donations += Number(d.amount || 0);
      }
    }
    const byMonth = Array.from(monthMap.entries()).map(([month, vals]) => ({
      month,
      ...vals,
    }));

    return NextResponse.json({
      stats: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        totalUsers: totalUsers || 0,
        totalDonationsAmount,
        pendingDonationsCount,
      },
      charts: {
        byCategory,
        byRegion,
        byMonth,
      },
      latestPending: reqList.filter((r) => r.status === 'pending').slice(0, 6),
      recentActivity: auditLogs || [],
    });
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAUTHORIZED' || err.message === 'FORBIDDEN')) {
      return NextResponse.json({ error: err.message }, { status: err.message === 'UNAUTHORIZED' ? 401 : 403 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

