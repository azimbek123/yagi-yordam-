import { redirect, notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { RequestForm } from '@/components/requests/request-form';
import type { Category, HelpRequest } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function EditRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const supabase = createAdminSupabase();

  const [{ data: request }, { data: categories }] = await Promise.all([
    supabase.from('requests').select('*, images:request_images(*)').eq('id', id).maybeSingle(),
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
  ]);

  if (!request) notFound();

  const isAdmin = user.role === 'admin' || user.role === 'super_admin';
  if (request.user_id !== user.id && !isAdmin) {
    redirect('/profile');
  }

  return (
    <RequestForm
      categories={(categories || []) as Category[]}
      initialData={request as HelpRequest}
    />
  );
}

