export type Lang = 'zh' | 'en' | 'ko';
export type Currency = 'CNY' | 'USD';

export type CategoryKey = string;

export interface CategoryItem {
  slug: string;
  name_zh: string;
  name_en: string;
  icon_name: string;
  sort_order: number;
  experience_count?: number;
}

export interface BilingualText {
  zh: string;
  en: string;
}

export interface TimelineStep {
  time_zh: string;
  time_en: string;
  title_zh: string;
  title_en: string;
  desc_zh: string;
  desc_en: string;
}

export interface Experience {
  id: string;
  slug: string;
  category: string;
  destination_zh: string;
  destination_en: string;
  province_zh: string;
  province_en: string;
  title_zh: string;
  title_en: string;
  subtitle_zh: string;
  subtitle_en: string;
  description_zh: string;
  description_en: string;
  inheritor_name_zh: string;
  inheritor_name_en: string;
  inheritor_title_zh: string;
  inheritor_title_en: string;
  inheritor_bio_zh: string;
  inheritor_bio_en: string;
  inheritor_avatar: string;
  studio_name_zh: string;
  studio_name_en: string;
  host_auth_type: 'official_inheritor' | 'local_artisan';
  heritage_level: 'national' | 'provincial' | 'municipal' | 'none';
  heritage_project_name: string;
  is_verified: boolean;
  duration_hours: number;
  max_group_size: number;
  price_cny: number;
  insurance_fee_cny: number;
  rating: number;
  review_count: number;
  images: string[];
  highlights: BilingualText[];
  timeline: TimelineStep[];
  inclusions: BilingualText[];
  meeting_point_zh: string;
  meeting_point_en: string;
  transit_tips_zh: string;
  transit_tips_en: string;
  featured: boolean;
  created_at: string;
  available_spots?: number | null;
  next_slot_date?: string | null;
}

export interface ExperienceSlot {
  id: string;
  experience_id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  remaining: number;
  status: 'open' | 'closed';
}

export interface Review {
  id: string;
  experience_id: string;
  author_name: string;
  author_origin_zh: string;
  author_origin_en: string;
  rating: number;
  craft_score: number;
  story_score: number;
  hospitality_score: number;
  value_score: number;
  comment_zh: string;
  comment_en: string;
  visit_date: string;
  created_at: string;
}

export interface RatingBreakdown {
  craft: number;
  storytelling: number;
  hospitality: number;
  value: number;
}

export interface BookingRecord {
  id: string;
  booking_code: string;
  experience_id: string;
  experience_title_zh: string;
  experience_title_en: string;
  destination_zh?: string;
  destination_en?: string;
  experience_slug?: string;
  slot_id: string;
  slot_date?: string;
  start_time?: string;
  end_time?: string;
  capacity?: number;
  booked_count?: number;
  guest_name: string;
  guest_contact: string;
  adults: number;
  children: number;
  total_guests: number;
  unit_price_cny: number;
  insurance_fee_cny: number;
  total_price_cny: number;
  special_requests: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  created_at?: string;
}

export interface HostExperienceSummary {
  id: string;
  slug: string;
  category: string;
  destination_zh: string;
  destination_en: string;
  title_zh: string;
  title_en: string;
  inheritor_name_zh: string;
  inheritor_name_en: string;
  host_auth_type: 'official_inheritor' | 'local_artisan';
  heritage_level: 'national' | 'provincial' | 'municipal' | 'none';
  heritage_project_name: string;
  certificate_no: string;
  certificate_proof_url: string;
  is_verified: number | boolean;
  price_cny: number;
  max_group_size: number;
  upcoming_slot_count: number;
  available_spots: number;
}
