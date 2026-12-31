-- 001_baseline_and_extensions.sql
-- Safe for both brand-new empty databases and pre-populated legacy Tasky databases.

CREATE SEQUENCE IF NOT EXISTS category_id_seq START WITH 100;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password TEXT NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  verification_status VARCHAR(50) DEFAULT 'unverified',
  reset_password_token VARCHAR(255),
  reset_password_expires TIMESTAMP WITHOUT TIME ZONE
);

CREATE TABLE IF NOT EXISTS categories (
  categoryid VARCHAR(50) PRIMARY KEY DEFAULT ('CAT-'::text || lpad((nextval('category_id_seq'::regclass))::text, 3, '0'::text)),
  categoryname VARCHAR(255) NOT NULL,
  description TEXT,
  category_image TEXT
);

CREATE TABLE IF NOT EXISTS provider_profiles (
  profile_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  phone_number VARCHAR(50),
  location TEXT,
  profile_image VARCHAR(500),
  category_ids VARCHAR(50)[],
  service_rates JSONB DEFAULT '[]'::jsonb,
  latitude NUMERIC(10, 8),
  longitude NUMERIC(11, 8)
);

CREATE TABLE IF NOT EXISTS provider_verifications (
  verification_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  id_front_path VARCHAR(500) NOT NULL,
  id_back_path VARCHAR(500),
  id_selfie_path VARCHAR(500),
  experience_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(50) DEFAULT 'pending',
  admin_remarks TEXT,
  submitted_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Additive columns on users
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Additive columns on categories
ALTER TABLE categories ADD COLUMN IF NOT EXISTS slug VARCHAR(120);
ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon_name VARCHAR(50) DEFAULT 'Wrench';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- Additive columns on provider_profiles
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS years_experience INTEGER DEFAULT 2;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS service_radius_km INTEGER DEFAULT 25;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT TRUE;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS response_time_mins INTEGER DEFAULT 30;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS completed_jobs_count INTEGER DEFAULT 0;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS avg_rating NUMERIC(3, 2) DEFAULT 0.00;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0;
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Additive columns on provider_verifications
ALTER TABLE provider_verifications ADD COLUMN IF NOT EXISTS reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE provider_verifications ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- Safe backfill of slugs & Lucide icon keys for existing categories where missing
UPDATE categories
SET
  slug = lower(regexp_replace(trim(categoryname), '[^a-zA-Z0-9]+', '-', 'g')),
  icon_name = CASE
    WHEN lower(categoryname) LIKE '%plumb%' THEN 'Droplets'
    WHEN lower(categoryname) LIKE '%electr%' THEN 'Zap'
    WHEN lower(categoryname) LIKE '%hvac%' OR lower(categoryname) LIKE '%aircon%' THEN 'Wind'
    WHEN lower(categoryname) LIKE '%paint%' THEN 'PaintRoller'
    WHEN lower(categoryname) LIKE '%lock%' THEN 'KeyRound'
    WHEN lower(categoryname) LIKE '%clean%' OR lower(categoryname) LIKE '%window%' OR lower(categoryname) LIKE '%carpet%' THEN 'Sparkles'
    WHEN lower(categoryname) LIKE '%pest%' THEN 'BugOff'
    WHEN lower(categoryname) LIKE '%lawn%' OR lower(categoryname) LIKE '%landscap%' OR lower(categoryname) LIKE '%garden%' THEN 'Trees'
    WHEN lower(categoryname) LIKE '%pressure%' THEN 'Waves'
    WHEN lower(categoryname) LIKE '%pool%' THEN 'LifeBuoy'
    WHEN lower(categoryname) LIKE '%roof%' THEN 'Home'
    WHEN lower(categoryname) LIKE '%mov%' THEN 'Truck'
    WHEN lower(categoryname) LIKE '%floor%' OR lower(categoryname) LIKE '%til%' THEN 'Grid2x2'
    WHEN lower(categoryname) LIKE '%car%' OR lower(categoryname) LIKE '%mechanic%' OR lower(categoryname) LIKE '%windshield%' THEN 'Car'
    ELSE 'Wrench'
  END,
  is_featured = CASE
    WHEN lower(categoryname) IN (
      'plumbing',
      'electrical',
      'hvac services',
      'house cleaning',
      'car detailing',
      'locksmith'
    ) THEN TRUE
    ELSE COALESCE(is_featured, FALSE)
  END
WHERE slug IS NULL;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, verification_status);
CREATE INDEX IF NOT EXISTS idx_provider_profiles_categories ON provider_profiles USING GIN (category_ids);
CREATE INDEX IF NOT EXISTS idx_provider_profiles_rating ON provider_profiles (avg_rating DESC, review_count DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_user_latest ON provider_verifications (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_status ON provider_verifications (status, submitted_at ASC);
