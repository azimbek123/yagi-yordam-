import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getCurrentUser } from '@/lib/auth';
import { formatUZS, getKindnessRank } from '@/lib/utils';
import type { Language } from '@/types/database';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(req: NextRequest) {
  try {
    const { messages = [], locale = 'uz' } = (await req.json()) as {
      messages: ChatMessage[];
      locale?: Language;
    };
    const lastMsg = messages[messages.length - 1]?.content?.trim() || '';
    if (!lastMsg) {
      return NextResponse.json({ reply: '...' });
    }

    const supabase = createAdminSupabase();
    const user = await getCurrentUser();

    const [{ data: requests }, { data: callouts }] = await Promise.all([
      supabase
        .from('requests')
        .select('id, title, region, urgency, amount_needed, amount_collected')
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('city_callouts')
        .select('id, title, region, event_date, event_time, participants_count')
        .gte('event_date', new Date().toISOString().slice(0, 10))
        .order('event_date', { ascending: true })
        .limit(10),
    ]);

    const activeReqs = (requests || []).filter((r) => r.amount_collected < r.amount_needed);
    const completedReqs = (requests || []).filter((r) => r.amount_collected >= r.amount_needed);
    const criticalReqs = activeReqs.filter((r) => r.urgency === 'critical' || r.urgency === 'high');

    let userDeeds = 0;
    if (user) {
      const { count } = await supabase
        .from('donations')
        .select('id', { count: 'exact', head: true })
        .eq('donor_id', user.id)
        .eq('status', 'confirmed');
      userDeeds = count ?? 0;
    }

    // If GEMINI_API_KEY is configured, use real Gemini API with live platform context
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const contextPrompt =
          `You are Yordam AI, the helpful, warm, empathetic AI assistant for Yordam (Uzbekistan charity & community platform). ` +
          `Reply in ${locale === 'ru' ? 'Russian' : locale === 'en' ? 'English' : 'Uzbek'}. Keep answers concise and actionable.\n` +
          `Live platform data:\n` +
          `- Active help requests (${activeReqs.length}): ${activeReqs
            .slice(0, 8)
            .map((r) => `${r.title} (${r.region}, urgency=${r.urgency}, ${r.amount_collected}/${r.amount_needed} UZS)`)
            .join('; ')}\n` +
          `- Completed requests: ${completedReqs.length}\n` +
          `- Upcoming city callouts/hashar (${callouts?.length || 0}): ${(callouts || [])
            .map((c) => `${c.title} (${c.region}, ${c.event_date} ${c.event_time})`)
            .join('; ')}\n` +
          (user ? `- Current user: ${user.name}, confirmed good deeds: ${userDeeds}, rank: ${getKindnessRank(userDeeds).title_uz}\n` : '');

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: contextPrompt }] },
              contents: messages.slice(-8).map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
            }),
          }
        );

        if (geminiRes.ok) {
          const gData = await geminiRes.json();
          const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return NextResponse.json({ reply: text });
        }
      } catch {
        // Fallback to smart local engine below
      }
    }

    // Smart context-aware local AI engine (works 100% offline/without paid API key)
    const q = lastMsg.toLowerCase();
    const isRu = locale === 'ru';
    const isEn = locale === 'en';

    // 1. Urgent / who needs help most
    if (/shoshilinch|zarur|urgent|сроч|tez|kimga|кто|who|yordam kerak/i.test(q)) {
      const list = (criticalReqs.length > 0 ? criticalReqs : activeReqs).slice(0, 3);
      if (list.length === 0) {
        return NextResponse.json({
          reply: isRu
            ? 'Сейчас все активные сборы закрыты! Вы можете создать заявку или присоединиться к городскому хашару.'
            : isEn
              ? 'All current requests are fulfilled! You can create a new request or join a city callout.'
              : 'Hozircha barcha faol murojaatlar yopilgan! Yangi murojaat qo‘shishingiz yoki shahar hashariga qo‘shilishingiz mumkin.',
        });
      }
      const lines = list
        .map(
          (r, i) =>
            `${i + 1}. **${r.title}** (${r.region}) — ${formatUZS(r.amount_collected, locale)} / ${formatUZS(r.amount_needed, locale)}`
        )
        .join('\n');
      return NextResponse.json({
        reply: isRu
          ? `Вот самые срочные заявки сейчас:\n\n${lines}\n\nНажмите на любую точку на карте, чтобы помочь.`
          : isEn
            ? `Here are the most urgent requests right now:\n\n${lines}\n\nTap any pin on the map to help.`
            : `Hozir eng shoshilinch yordam kutayotgan murojaatlar:\n\n${lines}\n\nXaritadan istalgan nuqtani bosib bevosita yordam berishingiz mumkin.`,
      });
    }

    // 2. City callout / hashar
    if (/shahar|hashar|chaqir|tadbir|субботник|callout|event/i.test(q)) {
      if (!callouts || callouts.length === 0) {
        return NextResponse.json({
          reply: isRu
            ? 'Пока нет запланированных городских сборов. Вы можете создать свой призыв (до 2 раз в месяц) во вкладке «Shaharga chaqirish»!'
            : isEn
              ? 'No upcoming city callouts yet. You can organize one (up to 2 times/month) in the City Callouts tab!'
              : 'Hozircha rejalashtirilgan shahar hashari yo‘q. Yuqoridagi «Shaharga chaqiruv» tugmasi orqali oyiga 2 martagacha chaqiruv e’lon qilishingiz mumkin!',
        });
      }
      const cLines = callouts
        .slice(0, 3)
        .map((c, i) => `${i + 1}. **${c.title}** — 📍 ${c.region} (${c.event_date} ${c.event_time}, ${c.participants_count} kishi)`)
        .join('\n');
      return NextResponse.json({
        reply: isRu
          ? `Ближайшие городские сборы:\n\n${cLines}`
          : isEn
            ? `Upcoming city callouts:\n\n${cLines}`
            : `Yaqinlashayotgan shahar chaqiruvlari:\n\n${cLines}`,
      });
    }

    // 3. Ranks / Unvon
    if (/unvon|daraja|reyting|rank|звани|уровен|yaxshilik/i.test(q)) {
      const rank = getKindnessRank(userDeeds);
      return NextResponse.json({
        reply: isRu
          ? `Система званий добра:\n• 1+ — 🌱 Начинающий добродетель\n• 10+ — 🌟 Хороший человек\n• 30+ — 💎 Очень хороший человек\n• 50+ — 👑 Народный герой\n• 100+ — 🏆 Легенда добра\n\nВаш текущий статус: ${rank.emoji} ${rank.title_ru} (${userDeeds} добрых дел).`
          : isEn
            ? `Kindness Ranks:\n• 1+ — 🌱 Growing Good Person\n• 10+ — 🌟 Good Person\n• 30+ — 💎 Very Good Person\n• 50+ — 👑 People's Hero\n• 100+ — 🏆 Legend of Kindness\n\nYour rank: ${rank.emoji} ${rank.title_en} (${userDeeds} deeds).`
            : `Yaxshilik unvonlari tizimi:\n• 1+ — 🌱 Yaxshi bo‘layotgan odam\n• 10+ — 🌟 Yaxshi inson\n• 30+ — 💎 Juda yaxshi odam\n• 50+ — 👑 Xalq qahramoni\n• 100+ — 🏆 Yaxshilik afsonasi\n\nSizning hozirgi unvoningiz: ${rank.emoji} **${rank.title_uz}** (${userDeeds} ta yaxshilik).`,
      });
    }

    // 4. Region search
    const regionMatch = activeReqs.find((r) => q.includes(r.region.toLowerCase()));
    if (regionMatch) {
      const regReqs = activeReqs.filter((r) => r.region.toLowerCase() === regionMatch.region.toLowerCase()).slice(0, 3);
      const lines = regReqs
        .map((r, i) => `${i + 1}. **${r.title}** — ${formatUZS(r.amount_collected, locale)} / ${formatUZS(r.amount_needed, locale)}`)
        .join('\n');
      return NextResponse.json({
        reply: `${regionMatch.region} hududidagi faol murojaatlar:\n\n${lines}`,
      });
    }

    // Default helpful response
    return NextResponse.json({
      reply: isRu
        ? `Здравствуйте! Я **Yordam AI** 🤝\nСейчас на платформе **${activeReqs.length}** активных и **${completedReqs.length}** завершённых сборов.\nСпросите меня о срочных заявках, сборах в вашем городе, хашарах или системе званий!`
        : isEn
          ? `Hello! I am **Yordam AI** 🤝\nThere are currently **${activeReqs.length}** active and **${completedReqs.length}** completed requests.\nAsk me about urgent requests, city callouts, or kindness ranks!`
          : `Assalomu alaykum! Men **Yordam AI** yordamchisiman 🤝\nHozir platformada **${activeReqs.length}** ta faol va **${completedReqs.length}** ta to‘ldirilgan murojaat bor.\nMendan eng shoshilinch murojaatlar, hududlar, shahar hasharlari yoki yaxshilik unvonlari haqida so‘rashingiz mumkin!`,
    });
  } catch {
    return NextResponse.json({ reply: 'Xatolik yuz berdi, qayta urinib ko‘ring.' }, { status: 500 });
  }
}

