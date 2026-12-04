-- 001_member_portal_schema.up.sql
-- Additive, non-destructive migration for GlowRep Member Portal

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Extend members with optional member-portal profile fields
ALTER TABLE members
  ADD COLUMN IF NOT EXISTS first_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS last_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS weight DECIMAL(5, 2),
  ADD COLUMN IF NOT EXISTS height DECIMAL(5, 2),
  ADD COLUMN IF NOT EXISTS age INTEGER,
  ADD COLUMN IF NOT EXISTS photo TEXT,
  ADD COLUMN IF NOT EXISTS member_code VARCHAR(50),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);

-- 2. Extend attendance with check-out & duration tracking
ALTER TABLE attendance
  ADD COLUMN IF NOT EXISTS check_out_time TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'Present';

CREATE INDEX IF NOT EXISTS idx_attendance_member_checkin ON attendance(member_id, check_in_time DESC);

-- 3. Member OTP requests (hashed, short TTL, single-use)
CREATE TABLE IF NOT EXISTS member_otp (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_member_otp_phone_created ON member_otp(phone, created_at DESC);

-- 4. Member refresh tokens (hashed, revocable)
CREATE TABLE IF NOT EXISTS member_refresh_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_member_refresh_tokens_member ON member_refresh_tokens(member_id);

-- 5. Workout library & assigned plans
CREATE TABLE IF NOT EXISTS workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  sets VARCHAR(50) DEFAULT '3',
  reps VARCHAR(50) DEFAULT '12',
  duration VARCHAR(50) DEFAULT '20m',
  calories VARCHAR(50),
  difficulty VARCHAR(50) DEFAULT 'Intermediate',
  target_muscle VARCHAR(100),
  instructions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workout_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  goal VARCHAR(120),
  start_date DATE DEFAULT CURRENT_DATE,
  target_days_per_week INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plan_id UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  workout_id UUID REFERENCES workouts(id) ON DELETE SET NULL,
  day_of_week VARCHAR(20) NOT NULL,
  exercise_name VARCHAR(255) NOT NULL,
  category VARCHAR(80),
  sets VARCHAR(50) DEFAULT '3',
  reps VARCHAR(50) DEFAULT '12',
  weight VARCHAR(50),
  description TEXT,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_workout_exercises_plan ON workout_exercises(plan_id, day_of_week);

CREATE TABLE IF NOT EXISTS member_workout_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  start_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_member_workout_assignments_member ON member_workout_assignments(member_id);

CREATE TABLE IF NOT EXISTS member_workout_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  day_of_week VARCHAR(20) NOT NULL,
  completed_exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_member_workout_logs_member ON member_workout_logs(member_id, plan_id, logged_date DESC);

-- 6. Diet plans & meals
CREATE TABLE IF NOT EXISTS diet_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_diet_plans_member ON diet_plans(member_id);

CREATE TABLE IF NOT EXISTS diet_meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  diet_plan_id UUID NOT NULL REFERENCES diet_plans(id) ON DELETE CASCADE,
  day_of_week VARCHAR(20) NOT NULL,
  meal_type VARCHAR(80) NOT NULL,
  item_name VARCHAR(255) NOT NULL,
  food_type VARCHAR(30) DEFAULT 'Veg',
  timing VARCHAR(50),
  quantity VARCHAR(50),
  unit VARCHAR(50),
  description TEXT,
  calories INTEGER,
  protein DECIMAL(6, 2),
  carbs DECIMAL(6, 2),
  fats DECIMAL(6, 2),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_diet_meals_plan ON diet_meals(diet_plan_id, day_of_week);

-- 7. Water intake logs
CREATE TABLE IF NOT EXISTS water_intake_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  glasses INTEGER NOT NULL DEFAULT 0,
  target INTEGER NOT NULL DEFAULT 8,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (member_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_water_intake_logs_member ON water_intake_logs(member_id, log_date DESC);

-- 8. Member feedback
CREATE TABLE IF NOT EXISTS member_feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  message TEXT NOT NULL,
  reply TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_member_feedback_member ON member_feedback(member_id, created_at DESC);

-- 9. Trainers & transformation success stories
CREATE TABLE IF NOT EXISTS trainers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gym_id UUID REFERENCES gyms(id) ON DELETE SET NULL,
  first_name VARCHAR(120) NOT NULL,
  last_name VARCHAR(120) NOT NULL,
  photo TEXT,
  experience INTEGER DEFAULT 1,
  gym_activities JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_present BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trainer_stories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainer_id UUID REFERENCES trainers(id) ON DELETE SET NULL,
  gym_id UUID REFERENCES gyms(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  before_image TEXT,
  after_image TEXT,
  duration VARCHAR(80),
  description TEXT,
  member_name VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
