CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS classes (
 id text PRIMARY KEY, name text NOT NULL UNIQUE, program text NOT NULL,
 shift text NOT NULL CHECK (shift IN ('MORNING','AFTERNOON'))
);
CREATE TABLE IF NOT EXISTS users (
 id text PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL, password_hash text NOT NULL,
 role text NOT NULL CHECK (role IN ('COMTING','STUDENT')), class_id text NOT NULL REFERENCES classes(id),
 active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS rooms (
 id text PRIMARY KEY, code text NOT NULL UNIQUE, floor integer NOT NULL CHECK (floor BETWEEN 1 AND 3), program text NOT NULL
);
CREATE TABLE IF NOT EXISTS room_allocations (
 id text PRIMARY KEY, room_id text NOT NULL REFERENCES rooms(id), class_id text NOT NULL REFERENCES classes(id),
 shift text NOT NULL CHECK (shift IN ('MORNING','AFTERNOON')), UNIQUE(room_id,shift), UNIQUE(class_id,shift)
);
CREATE TABLE IF NOT EXISTS daily_confirmations (
 allocation_id text NOT NULL REFERENCES room_allocations(id), date date NOT NULL,
 decision text NOT NULL CHECK (decision IN ('YES','NO','RELEASED')), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(allocation_id,date)
);
CREATE TABLE IF NOT EXISTS room_bookings (
 id uuid PRIMARY KEY, room_id text NOT NULL REFERENCES rooms(id), class_id text NOT NULL REFERENCES classes(id),
 date date NOT NULL, shift text NOT NULL CHECK (shift IN ('MORNING','AFTERNOON')),
 started_at timestamptz NOT NULL DEFAULT now(), released_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS booking_room_active ON room_bookings(room_id,date,shift) WHERE released_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS booking_class_active ON room_bookings(class_id,date,shift) WHERE released_at IS NULL;
CREATE TABLE IF NOT EXISTS sessions (
 token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_attempts (
 email text PRIMARY KEY, attempts integer NOT NULL DEFAULT 1, window_start timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
 endpoint text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 p256dh text NOT NULL, auth text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS push_deliveries (
 user_id text NOT NULL REFERENCES users(id), date date NOT NULL, shift text NOT NULL,
 claimed_at timestamptz NOT NULL DEFAULT now(), outcome text NOT NULL DEFAULT 'CLAIMED',
 PRIMARY KEY(user_id,date,shift)
);

