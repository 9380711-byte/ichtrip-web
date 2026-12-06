-- ICH Trip (非遗造物行) Cloudflare D1 Database Schema
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  slug TEXT PRIMARY KEY,
  name_zh TEXT NOT NULL,
  name_en TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'Sparkles',
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories(sort_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL REFERENCES categories(slug) ON UPDATE CASCADE,
  destination_zh TEXT NOT NULL,
  destination_en TEXT NOT NULL,
  province_zh TEXT NOT NULL,
  province_en TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  title_en TEXT NOT NULL,
  subtitle_zh TEXT NOT NULL,
  subtitle_en TEXT NOT NULL,
  description_zh TEXT NOT NULL,
  description_en TEXT NOT NULL,
  inheritor_name_zh TEXT NOT NULL,
  inheritor_name_en TEXT NOT NULL,
  inheritor_title_zh TEXT NOT NULL,
  inheritor_title_en TEXT NOT NULL,
  inheritor_bio_zh TEXT NOT NULL,
  inheritor_bio_en TEXT NOT NULL,
  inheritor_avatar TEXT NOT NULL,
  studio_name_zh TEXT NOT NULL,
  studio_name_en TEXT NOT NULL,
  host_auth_type TEXT NOT NULL DEFAULT 'official_inheritor' CHECK (
    host_auth_type IN ('official_inheritor', 'local_artisan')
  ),
  heritage_level TEXT NOT NULL DEFAULT 'none' CHECK (
    heritage_level IN ('national', 'provincial', 'municipal', 'none')
  ),
  heritage_project_name TEXT NOT NULL DEFAULT '',
  certificate_no TEXT NOT NULL DEFAULT '',
  certificate_proof_url TEXT NOT NULL DEFAULT '',
  is_verified INTEGER NOT NULL DEFAULT 0,
  duration_hours REAL NOT NULL,
  max_group_size INTEGER NOT NULL,
  price_cny INTEGER NOT NULL,
  insurance_fee_cny INTEGER NOT NULL DEFAULT 30,
  rating REAL NOT NULL DEFAULT 4.95,
  review_count INTEGER NOT NULL DEFAULT 0,
  images_json TEXT NOT NULL,
  highlights_json TEXT NOT NULL,
  timeline_json TEXT NOT NULL,
  inclusions_json TEXT NOT NULL,
  meeting_point_zh TEXT NOT NULL,
  meeting_point_en TEXT NOT NULL,
  transit_tips_zh TEXT NOT NULL,
  transit_tips_en TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_experiences_category ON experiences(category);
CREATE INDEX IF NOT EXISTS idx_experiences_featured ON experiences(featured);

CREATE TABLE IF NOT EXISTS experience_slots (
  id TEXT PRIMARY KEY,
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  slot_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  remaining_capacity INTEGER GENERATED ALWAYS AS (capacity - booked_count) VIRTUAL CHECK (remaining_capacity >= 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  UNIQUE(experience_id, slot_date, start_time)
);

CREATE INDEX IF NOT EXISTS idx_slots_exp_date ON experience_slots(experience_id, slot_date);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  booking_code TEXT UNIQUE NOT NULL,
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  slot_id TEXT NOT NULL REFERENCES `experience_slots`(id) ON DELETE CASCADE,
  guest_name TEXT NOT NULL,
  guest_contact TEXT NOT NULL,
  adults INTEGER NOT NULL DEFAULT 1 CHECK (adults >= 1),
  children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
  total_guests INTEGER NOT NULL CHECK (total_guests >= 1),
  unit_price_cny INTEGER NOT NULL,
  insurance_fee_cny INTEGER NOT NULL,
  total_price_cny INTEGER NOT NULL,
  special_requests TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_exp ON bookings(experience_id);
CREATE INDEX IF NOT EXISTS idx_bookings_slot ON bookings(slot_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_origin_zh TEXT NOT NULL,
  author_origin_en TEXT NOT NULL,
  rating REAL NOT NULL,
  craft_score REAL NOT NULL DEFAULT 5.0,
  story_score REAL NOT NULL DEFAULT 5.0,
  hospitality_score REAL NOT NULL DEFAULT 5.0,
  value_score REAL NOT NULL DEFAULT 4.9,
  comment_zh TEXT NOT NULL,
  comment_en TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reviews_exp ON reviews(experience_id);

CREATE TABLE IF NOT EXISTS host_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  craft_title TEXT NOT NULL,
  city TEXT NOT NULL,
  contact TEXT NOT NULL,
  bio TEXT,
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
