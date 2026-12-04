export interface UzbekistanRegion {
  id: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  lat: number;
  lng: number;
}

export const UZBEKISTAN_CENTER: [number, number] = [41.3775, 64.5853];
export const UZBEKISTAN_DEFAULT_ZOOM = 6;

export const UZBEKISTAN_REGIONS: UzbekistanRegion[] = [
  { id: 'Tashkent', name_uz: 'Toshkent shahri', name_ru: 'г. Ташкент', name_en: 'Tashkent City', lat: 41.2995, lng: 69.2401 },
  { id: 'Tashkent Region', name_uz: 'Toshkent viloyati', name_ru: 'Ташкентская область', name_en: 'Tashkent Region', lat: 41.1167, lng: 69.5667 },
  { id: 'Samarkand', name_uz: 'Samarqand', name_ru: 'Самарканд', name_en: 'Samarkand', lat: 39.6542, lng: 66.9597 },
  { id: 'Bukhara', name_uz: 'Buxoro', name_ru: 'Бухара', name_en: 'Bukhara', lat: 39.7747, lng: 64.4286 },
  { id: 'Fergana', name_uz: "Farg'ona", name_ru: 'Фергана', name_en: 'Fergana', lat: 40.3864, lng: 71.7864 },
  { id: 'Andijan', name_uz: 'Andijon', name_ru: 'Андижан', name_en: 'Andijan', lat: 40.7821, lng: 72.3442 },
  { id: 'Namangan', name_uz: 'Namangan', name_ru: 'Наманган', name_en: 'Namangan', lat: 40.9983, lng: 71.6726 },
  { id: 'Kashkadarya', name_uz: 'Qashqadaryo', name_ru: 'Кашкадарья', name_en: 'Kashkadarya', lat: 38.8606, lng: 65.7891 },
  { id: 'Surkhandarya', name_uz: 'Surxondaryo', name_ru: 'Сурхандарья', name_en: 'Surkhandarya', lat: 37.2242, lng: 67.2783 },
  { id: 'Khorezm', name_uz: 'Xorazm', name_ru: 'Хорезм', name_en: 'Khorezm', lat: 41.5500, lng: 60.6333 },
  { id: 'Karakalpakstan', name_uz: "Qoraqalpog'iston", name_ru: 'Каракалпакстан', name_en: 'Karakalpakstan', lat: 42.4619, lng: 59.6166 },
  { id: 'Navoi', name_uz: 'Navoiy', name_ru: 'Навои', name_en: 'Navoi', lat: 40.0844, lng: 65.3792 },
  { id: 'Jizzakh', name_uz: 'Jizzax', name_ru: 'Джизак', name_en: 'Jizzakh', lat: 40.1158, lng: 67.8422 },
  { id: 'Syrdarya', name_uz: 'Sirdaryo', name_ru: 'Сырдарья', name_en: 'Syrdarya', lat: 40.4897, lng: 68.7842 },
];

export const URGENCY_LEVELS = ['low', 'medium', 'high', 'critical'] as const;

export const SESSION_COOKIE_NAME = 'yordam_session';
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

