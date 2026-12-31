-- 002_marketplace_tables.sql
-- Adds in-app bookings, double-booking prevention, booking messages, verified reviews,
-- favorites, and notifications.

CREATE TABLE IF NOT EXISTS bookings (
  booking_id SERIAL PRIMARY KEY,
  booking_code VARCHAR(24) UNIQUE NOT NULL,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_profile_id INTEGER NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE,
  category_id VARCHAR(50) REFERENCES categories(categoryid) ON DELETE SET NULL,
  service_name VARCHAR(160) NOT NULL,
  quoted_price NUMERIC(10, 2) NOT NULL CHECK (quoted_price >= 0),
  scheduled_date DATE NOT NULL,
  scheduled_slot VARCHAR(40) NOT NULL,
  service_address TEXT NOT NULL,
  notes TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled')),
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_exclusive_slot
  ON bookings (provider_id, scheduled_date, scheduled_slot)
  WHERE status IN ('accepted', 'in_progress');

CREATE INDEX IF NOT EXISTS idx_bookings_client ON bookings (client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON bookings (provider_id, status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status, created_at DESC);

CREATE TABLE IF NOT EXISTS booking_messages (
  message_id SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_messages_booking ON booking_messages (booking_id, created_at ASC);

CREATE TABLE IF NOT EXISTS reviews (
  review_id SERIAL PRIMARY KEY,
  booking_id INTEGER UNIQUE NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_profile_id INTEGER NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  provider_reply TEXT,
  provider_replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_profile ON reviews (provider_profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_client ON reviews (client_id);

CREATE TABLE IF NOT EXISTS favorites (
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_profile_id INTEGER NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (client_id, provider_profile_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  link_url VARCHAR(255),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read, created_at DESC);
