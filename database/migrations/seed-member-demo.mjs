import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const backendNodeModules = path.resolve(__dirname, '../../backend/node_modules');
const pg = require(path.join(backendNodeModules, 'pg'));
const dotenv = require(path.join(backendNodeModules, 'dotenv'));

dotenv.config({ path: path.resolve(__dirname, '../../backend/.env') });

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgrespassword@localhost:5433/glowrep',
});

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Ensure active test members have non-expired dates & basic profile metadata for demo
    await client.query(`
      UPDATE members
      SET
        first_name = COALESCE(first_name, SPLIT_PART(name, ' ', 1)),
        last_name = COALESCE(last_name, NULLIF(SUBSTRING(name FROM POSITION(' ' IN name) + 1), ''), 'Member'),
        weight = COALESCE(weight, 74),
        height = COALESCE(height, 176),
        age = COALESCE(age, 27),
        member_code = COALESCE(member_code, 'GLW' || LPAD(RIGHT(phone, 4), 4, '0')),
        membership_expiry = CASE
          WHEN status = 'ACTIVE' AND (membership_expiry IS NULL OR membership_expiry < CURRENT_DATE)
          THEN (CURRENT_DATE + INTERVAL '30 days')::date
          ELSE membership_expiry
        END
      WHERE deleted_at IS NULL;
    `);

    const gymsRes = await client.query('SELECT id FROM gyms LIMIT 1');
    const gymId = gymsRes.rows[0]?.id || null;

    // 2. Seed Workout Library
    const wCount = await client.query('SELECT COUNT(*)::int AS cnt FROM workouts');
    let workoutIds = [];
    if (wCount.rows[0].cnt === 0) {
      const library = [
        {
          title: 'Barbell Bench Press',
          category: 'Strength',
          description: 'Classic compound chest movement targeting pectorals, anterior deltoids, and triceps.',
          images: ['https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80'],
          sets: '4',
          reps: '8-10',
          duration: '25m',
          calories: '240 kcal',
          difficulty: 'Intermediate',
          target_muscle: 'Chest & Triceps',
          instructions: ['Retract shoulder blades and plant feet firmly.', 'Lower bar slowly to mid-chest.', 'Press explosively back to lockout.'],
        },
        {
          title: 'HIIT Treadmill Sprints',
          category: 'HIIT',
          description: 'High-intensity interval sprints designed to torch fat and elevate VO2 max.',
          images: ['https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=800&q=80'],
          sets: '8',
          reps: '30s Sprint',
          duration: '20m',
          calories: '340 kcal',
          difficulty: 'Advanced',
          target_muscle: 'Full Body / Conditioning',
          instructions: ['Warm up 5 minutes at brisk jog.', 'Sprint 30 seconds at 85-90% effort.', 'Recover 60 seconds walking between rounds.'],
        },
        {
          title: 'Barbell Back Squat',
          category: 'Strength',
          description: 'Foundational lower-body strength builder targeting quads, glutes, and core stability.',
          images: ['https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80'],
          sets: '4',
          reps: '8',
          duration: '30m',
          calories: '290 kcal',
          difficulty: 'Intermediate',
          target_muscle: 'Quads & Glutes',
          instructions: ['Brace core and keep chest upright.', 'Descend until thighs are parallel.', 'Drive through mid-foot to stand.'],
        },
        {
          title: 'Steady State Cycling',
          category: 'Cardio',
          description: 'Low-impact aerobic endurance ride for cardiovascular stamina and active recovery.',
          images: ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80'],
          sets: '1',
          reps: '35 min',
          duration: '35m',
          calories: '310 kcal',
          difficulty: 'Beginner',
          target_muscle: 'Cardiovascular / Legs',
          instructions: ['Adjust seat height to hip level.', 'Maintain 75-85 RPM cadence.', 'Keep breathing rhythmic throughout.'],
        },
        {
          title: 'Mobility Flow Yoga',
          category: 'Yoga',
          description: 'Guided dynamic stretching flow to release tight hips, thoracic spine, and hamstrings.',
          images: ['https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80'],
          sets: '3',
          reps: '60s Hold',
          duration: '25m',
          calories: '120 kcal',
          difficulty: 'Beginner',
          target_muscle: 'Core & Flexibility',
          instructions: ['Inhale as you lengthen the spine.', 'Move smoothly between downward dog and cobra.', 'Hold deep stretches without bouncing.'],
        },
        {
          title: 'Kettlebell Functional Circuit',
          category: 'Functional',
          description: 'Explosive kettlebell swings, goblet squats, and carries for athletic power.',
          images: ['https://images.unsplash.com/photo-1517963879466-dbbcd8ebb0a9?auto=format&fit=crop&w=800&q=80'],
          sets: '4',
          reps: '15',
          duration: '25m',
          calories: '280 kcal',
          difficulty: 'Intermediate',
          target_muscle: 'Posterior Chain',
          instructions: ['Hinge at hips rather than squatting on swings.', 'Snap hips forward forcefully.', 'Control the descent with tight lats.'],
        },
      ];

      for (const item of library) {
        const res = await client.query(
          `INSERT INTO workouts (title, category, description, images, sets, reps, duration, calories, difficulty, target_muscle, instructions)
           VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11::jsonb)
           RETURNING id`,
          [
            item.title,
            item.category,
            item.description,
            JSON.stringify(item.images),
            item.sets,
            item.reps,
            item.duration,
            item.calories,
            item.difficulty,
            item.target_muscle,
            JSON.stringify(item.instructions),
          ],
        );
        workoutIds.push(res.rows[0].id);
      }
    } else {
      const existing = await client.query('SELECT id FROM workouts');
      workoutIds = existing.rows.map((r) => r.id);
    }

    // 3. Seed Default Workout Plan + Exercises
    const wpCount = await client.query('SELECT id FROM workout_plans LIMIT 1');
    let planId = wpCount.rows[0]?.id;
    if (!planId) {
      const wpRes = await client.query(
        `INSERT INTO workout_plans (name, goal, start_date, target_days_per_week)
         VALUES ('GlowRep Lean Strength Split', 'Hypertrophy & Conditioning', CURRENT_DATE, 5)
         RETURNING id`,
      );
      planId = wpRes.rows[0].id;

      const exercises = [
        ['Monday', 'Barbell Bench Press', 'Strength', '4', '8-10', '60 kg', 1],
        ['Monday', 'Incline Dumbbell Press', 'Strength', '3', '12', '20 kg', 2],
        ['Tuesday', 'Barbell Back Squat', 'Strength', '4', '8', '80 kg', 1],
        ['Tuesday', 'Romanian Deadlift', 'Strength', '3', '10', '70 kg', 2],
        ['Wednesday', 'HIIT Treadmill Sprints', 'HIIT', '8', '30s', 'Bodyweight', 1],
        ['Thursday', 'Pull-Ups & Lat Pulldown', 'Strength', '4', '10', '55 kg', 1],
        ['Thursday', 'Seated Cable Row', 'Strength', '3', '12', '50 kg', 2],
        ['Friday', 'Kettlebell Functional Circuit', 'Functional', '4', '15', '16 kg', 1],
        ['Saturday', 'Mobility Flow Yoga', 'Yoga', '3', '60s', 'Bodyweight', 1],
      ];

      for (const [day, name, cat, sets, reps, weight, order] of exercises) {
        await client.query(
          `INSERT INTO workout_exercises (plan_id, workout_id, day_of_week, exercise_name, category, sets, reps, weight, sort_order, images)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)`,
          [
            planId,
            workoutIds[0] || null,
            day,
            name,
            cat,
            sets,
            reps,
            weight,
            order,
            JSON.stringify(['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=600&q=80']),
          ],
        );
      }
    }

    // Assign plan & diet plan to active members who don't have one yet
    const membersRes = await client.query(
      'SELECT id FROM members WHERE deleted_at IS NULL',
    );
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    for (const m of membersRes.rows) {
      const assignCheck = await client.query(
        'SELECT id FROM member_workout_assignments WHERE member_id = $1 LIMIT 1',
        [m.id],
      );
      if (assignCheck.rows.length === 0 && planId) {
        await client.query(
          `INSERT INTO member_workout_assignments (member_id, plan_id, start_date, is_active)
           VALUES ($1, $2, CURRENT_DATE, true)`,
          [m.id, planId],
        );
      }

      const dietCheck = await client.query(
        'SELECT id FROM diet_plans WHERE member_id = $1 LIMIT 1',
        [m.id],
      );
      if (dietCheck.rows.length === 0) {
        const dpRes = await client.query(
          `INSERT INTO diet_plans (member_id, name, is_active)
           VALUES ($1, 'Lean Muscle High-Protein Plan', true)
           RETURNING id`,
          [m.id],
        );
        const dietPlanId = dpRes.rows[0].id;

        for (const day of days) {
          const meals = [
            ['Breakfast', 'Oats & Whey Protein Bowl', 'Veg', '08:00 AM', '1', 'Bowl', 'Rolled oats with 1 scoop whey, chia seeds, and berries.', 420],
            ['Lunch', 'Grilled Paneer / Chicken Quinoa', 'Veg', '01:30 PM', '250', 'g', 'High-protein balanced meal with steamed greens.', 540],
            ['Snack', 'Roasted Almonds & Green Tea', 'Veg', '05:00 PM', '30', 'g', 'Pre-workout clean energy snack.', 190],
            ['Dinner', 'Sauteed Tofu & Stir-Fry Veggies', 'Veg', '08:30 PM', '220', 'g', 'Light recovery dinner rich in micronutrients.', 380],
          ];
          for (let i = 0; i < meals.length; i++) {
            const [mType, item, fType, timing, qty, unit, desc, cal] = meals[i];
            await client.query(
              `INSERT INTO diet_meals (diet_plan_id, day_of_week, meal_type, item_name, food_type, timing, quantity, unit, description, calories, sort_order)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
              [dietPlanId, day, mType, item, fType, timing, qty, unit, desc, cal, i + 1],
            );
          }
        }
      }
    }

    // 4. Seed Trainers & Stories
    const tCount = await client.query('SELECT id FROM trainers LIMIT 1');
    let trainerId = tCount.rows[0]?.id;
    if (!trainerId) {
      const tRes = await client.query(
        `INSERT INTO trainers (gym_id, first_name, last_name, photo, experience, gym_activities, is_present)
         VALUES
           ($1, 'Arjun', 'Mehta', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80', 6, '["Strength Training", "Hypertrophy", "Powerlifting"]'::jsonb, true),
           ($1, 'Riya', 'Kapoor', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=400&q=80', 4, '["HIIT", "Yoga", "Mobility"]'::jsonb, true)
         RETURNING id`,
        [gymId],
      );
      trainerId = tRes.rows[0].id;
    }

    const sCount = await client.query('SELECT COUNT(*)::int AS cnt FROM trainer_stories');
    if (sCount.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO trainer_stories (trainer_id, gym_id, title, before_image, after_image, duration, description, member_name)
         VALUES (
           $1,
           $2,
           '12-Week Lean Recomposition',
           'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80',
           'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=600&q=80',
           '12 Weeks',
           'Dropped 9 kg body fat while increasing compound strength lifts across squat and bench press.',
           'Rohan S.'
         )`,
        [trainerId, gymId],
      );
    }

    await client.query('COMMIT');
    console.log('Member demo seed completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
