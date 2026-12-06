export type UserRole = 'user' | 'admin' | 'super_admin';
export type Language = 'uz' | 'ru' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';
export type RequestUrgency = 'low' | 'medium' | 'high' | 'critical';
export type RequestStatus = 'pending' | 'approved' | 'rejected';
export type DonationStatus = 'pending' | 'confirmed' | 'rejected';

export interface Profile {
  id: string;
  telegram_id: number;
  name: string;
  username: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  language: Language;
  theme: ThemeMode;
  is_blocked: boolean;
  lat?: number | null;
  lng?: number | null;
  region?: string | null;
  notify_nearby?: boolean;
  created_at: string;
  updated_at: string;
}

export interface CityCallout {
  id: string;
  user_id: string;
  title: string;
  reason: string;
  region: string;
  address: string;
  lat: number;
  lng: number;
  event_date: string;
  event_time: string;
  participants_count: number;
  created_at: string;
  creator?: Pick<Profile, 'id' | 'name' | 'username'>;
}

export interface Category {
  id: string;
  slug: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  icon: string;
  color: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface RequestImage {
  id: string;
  request_id: string;
  url: string;
  type: 'photo' | 'proof';
  sort_order: number;
  created_at: string;
}

export interface HelpRequest {
  id: string;
  user_id: string;
  category_id: string;
  title: string;
  description: string;
  region: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  bank_card: string;
  amount_needed: number;
  amount_collected: number;
  urgency: RequestUrgency;
  status: RequestStatus;
  rejection_reason: string | null;
  is_verified: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  instagram_url?: string | null;
  telegram_url?: string | null;
  other_url?: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations
  category?: Category;
  images?: RequestImage[];
  profile?: Pick<Profile, 'id' | 'name' | 'username' | 'telegram_id' | 'phone'>;
}

export interface Donation {
  id: string;
  request_id: string;
  donor_id: string | null;
  donor_name: string | null;
  amount: number;
  receipt_url: string | null;
  note: string | null;
  status: DonationStatus;
  confirmed_by: string | null;
  confirmed_at: string | null;
  created_at: string;
  request?: Pick<HelpRequest, 'id' | 'title' | 'region'>;
}

export interface AdminEntry {
  id: string;
  telegram_id: number;
  username: string | null;
  role: 'admin' | 'super_admin';
  added_by: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  admin?: Pick<Profile, 'id' | 'name' | 'username'>;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  logo_url: string | null;
  default_language: Language;
  enabled_languages: Language[];
  max_requests_per_user: number;
  announcement_uz: string;
  announcement_ru: string;
  announcement_en: string;
  announcement_active: boolean;
  bot_username: string;
  updated_at: string;
}

export interface SessionPayload {
  sub: string; // profile id
  telegram_id: number;
  role: UserRole;
  name: string;
}

