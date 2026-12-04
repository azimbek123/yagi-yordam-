import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { ProfileClient } from '@/components/profile/profile-client';
import type { HelpRequest } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const supabase = createAdminSupabase();
  const [{ data: requests }, { data: settings }] = await Promise.all([
    supabase
      .from('requests')
      .select('*, category:categories(*), images:request_images(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('site_settings').select('max_requests_per_user').eq('id', 1).maybeSingle(),
  ]);

  return (
    <ProfileClient
      user={user}
      initialRequests={(requests || []) as HelpRequest[]}
      maxRequests={settings?.max_requests_per_user ?? 3}
    />
  );
}

