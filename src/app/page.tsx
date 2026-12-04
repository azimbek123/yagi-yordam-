import { Suspense } from 'react';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { HomeExplorer } from '@/components/public/home-explorer';
import type { Category, HelpRequest, SiteSettings } from '@/types/database';

export const dynamic = 'force-dynamic';

async function getHomeData(): Promise<{
  requests: HelpRequest[];
  categories: Category[];
  settings: SiteSettings | null;
}> {
  try {
    if (!process.env.SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return { requests: [], categories: [], settings: null };
    }
    const supabase = createAdminSupabase();
    const [{ data: requests }, { data: categories }, { data: settings }] = await Promise.all([
      supabase
        .from('requests')
        .select('*, category:categories(*), images:request_images(*)')
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
      supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    return {
      requests: (requests || []) as HelpRequest[],
      categories: (categories || []) as Category[],
      settings: (settings || null) as SiteSettings | null,
    };
  } catch {
    return { requests: [], categories: [], settings: null };
  }
}

export default async function HomePage() {
  const { requests, categories, settings } = await getHomeData();

  return (
    <Suspense fallback={<div className="h-[calc(100vh-3.5rem)] flex items-center justify-center">Loading...</div>}>
      <HomeExplorer initialRequests={requests} categories={categories} settings={settings} />
    </Suspense>
  );
}
