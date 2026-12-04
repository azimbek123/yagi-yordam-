import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { RequestForm } from '@/components/requests/request-form';
import type { Category } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function NewRequestPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const supabase = createAdminSupabase();
  const [{ data: categories }, { data: settings }, { count }] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
    supabase.from('site_settings').select('max_requests_per_user').eq('id', 1).maybeSingle(),
    supabase.from('requests').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
  ]);

  const maxLimit = settings?.max_requests_per_user ?? 3;
  const used = count ?? 0;
  const isAdmin = user.role === 'admin' || user.role === 'super_admin';

  if (!isAdmin && used >= maxLimit) {
    return (
      <div className="max-w-md mx-auto mt-16 p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-center space-y-4">
        <div className="text-3xl font-extrabold text-amber-500">
          {used}/{maxLimit}
        </div>
        <h1 className="text-xl font-bold">Murojaatlar limiti tugadi</h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Har bir foydalanuvchi ko‘pi bilan {maxLimit} ta yordam so‘rovi yaratishi mumkin.
        </p>
        <Link
          href="/profile"
          className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          Profilga qaytish
        </Link>
      </div>
    );
  }

  return (
    <RequestForm
      categories={(categories || []) as Category[]}
      defaultPhone={user.phone}
    />
  );
}

