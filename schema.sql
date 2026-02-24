
-- PostgreSQL schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    partner_id UUID NOT NULL,
    booking_date DATE NOT NULL,
    slot_start TIME NOT NULL,
    slot_end TIME NOT NULL,
    status TEXT CHECK (status IN ('PENDING','CONFIRMED','CANCELLED','COMPLETED')),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(partner_id, booking_date, slot_start, slot_end)
);

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL,
    provider_payment_id TEXT UNIQUE,
    amount NUMERIC NOT NULL,
    currency TEXT,
    status TEXT CHECK(status IN ('PENDING','SUCCESS','FAILED','REFUNDED')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_partner_city ON partners(city);
CREATE INDEX idx_booking_partner_slot ON bookings(partner_id, booking_date, slot_start, slot_end);
CREATE INDEX idx_payment_booking ON payments(booking_id);
