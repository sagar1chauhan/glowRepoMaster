-- 001_member_portal_schema.down.sql
-- Reverses 001_member_portal_schema.up.sql cleanly

DROP TABLE IF EXISTS trainer_stories;
DROP TABLE IF EXISTS trainers;
DROP TABLE IF EXISTS member_feedback;
DROP TABLE IF EXISTS water_intake_logs;
DROP TABLE IF EXISTS diet_meals;
DROP TABLE IF EXISTS diet_plans;
DROP TABLE IF EXISTS member_workout_logs;
DROP TABLE IF EXISTS member_workout_assignments;
DROP TABLE IF EXISTS workout_exercises;
DROP TABLE IF EXISTS workout_plans;
DROP TABLE IF EXISTS workouts;
DROP TABLE IF EXISTS member_refresh_tokens;
DROP TABLE IF EXISTS member_otp;

DROP INDEX IF EXISTS idx_attendance_member_checkin;
ALTER TABLE attendance
  DROP COLUMN IF EXISTS status,
  DROP COLUMN IF EXISTS duration_minutes,
  DROP COLUMN IF EXISTS check_out_time;

DROP INDEX IF EXISTS idx_members_phone;
ALTER TABLE members
  DROP COLUMN IF EXISTS deleted_at,
  DROP COLUMN IF EXISTS member_code,
  DROP COLUMN IF EXISTS photo,
  DROP COLUMN IF EXISTS age,
  DROP COLUMN IF EXISTS height,
  DROP COLUMN IF EXISTS weight,
  DROP COLUMN IF EXISTS last_name,
  DROP COLUMN IF EXISTS first_name;
