import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';

export async function GET() {
  try {
    const supabase = createAdminSupabase();
    const { data } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    return NextResponse.json({
      settings: data || {
        id: 1,
        site_name: process.env.NEXT_PUBLIC_SITE_NAME || 'Yordam',
        default_language: 'uz',
        enabled_languages: ['uz', 'ru', 'en'],
        max_requests_per_user: 3,
        announcement_active: false,
        bot_username: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || '',
      },
    });
  } catch {
    return NextResponse.json({
      settings: {
        id: 1,
        site_name: process.env.NEXT_PUBLIC_SITE_NAME || 'Yordam',
        default_language: 'uz',
        enabled_languages: ['uz', 'ru', 'en'],
        max_requests_per_user: 3,
        announcement_active: false,
        bot_username: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || '',
      },
    });
  }
}

