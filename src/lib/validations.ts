import { z } from 'zod';

const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const optionalUrlSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/.+/i.test(v), 'URL must start with http:// or https://')
  .optional()
  .nullable();

export const createRequestSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(140),
  description: z.string().min(20, 'Description must be at least 20 characters').max(3000),
  category_id: z.string().regex(uuidRegex, 'Invalid category'),
  region: z.string().min(2).max(80),
  address: z.string().min(4).max(250),
  lat: z.number().min(36).max(46), // Uzbekistan lat bounds
  lng: z.number().min(55).max(74), // Uzbekistan lng bounds
  phone: z.string().regex(/^\+?[0-9\s-]{9,18}$/, 'Invalid phone number'),
  bank_card: z
    .string()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => /^\d{16}$/.test(v), 'Bank card must be 16 digits'),
  amount_needed: z.number().int().min(10000).max(5000000000),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  photos: z.array(z.string().url()).max(5).default([]),
  proofs: z.array(z.string().url()).max(5).default([]),
  instagram_url: optionalUrlSchema,
  telegram_url: optionalUrlSchema,
  other_url: optionalUrlSchema,
});

export const updateRequestSchema = createRequestSchema.partial();

export const createDonationSchema = z.object({
  request_id: z.string().regex(uuidRegex, 'Invalid request'),
  donor_name: z.string().max(80).optional().default('Anonim'),
  amount: z.number().int().min(1000, 'Minimum donation is 1,000 UZS').max(1000000000),
  receipt_url: z.string().url().optional().nullable(),
  note: z.string().max(300).optional().nullable(),
});

export const categorySchema = z.object({
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name_uz: z.string().min(2).max(80),
  name_ru: z.string().min(2).max(80),
  name_en: z.string().min(2).max(80),
  icon: z.string().min(1).max(40).default('heart'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#6366f1'),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().regex(/^\+?[0-9\s-]{9,18}$/).optional(),
  language: z.enum(['uz', 'ru', 'en']).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  lat: z.number().min(36).max(46).optional().nullable(),
  lng: z.number().min(55).max(74).optional().nullable(),
  region: z.string().max(80).optional().nullable(),
  notify_nearby: z.boolean().optional(),
});

export const siteSettingsSchema = z.object({
  site_name: z.string().min(2).max(60).optional(),
  logo_url: z.string().url().nullable().optional(),
  default_language: z.enum(['uz', 'ru', 'en']).optional(),
  enabled_languages: z.array(z.enum(['uz', 'ru', 'en'])).min(1).optional(),
  max_requests_per_user: z.number().int().min(1).max(20).optional(),
  announcement_uz: z.string().max(500).optional(),
  announcement_ru: z.string().max(500).optional(),
  announcement_en: z.string().max(500).optional(),
  announcement_active: z.boolean().optional(),
  bot_username: z.string().max(64).optional(),
});

export const broadcastSchema = z.object({
  message: z.string().min(3).max(3500),
  target: z.enum(['all', 'uz', 'ru', 'en']).default('all'),
});

