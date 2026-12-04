import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { LogWorkoutDto } from './dto/member-workouts.dto';

const DAYS_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

@Injectable()
export class MemberWorkoutsService {
  constructor(private readonly db: DatabaseService) {}

  async getAssignedWorkouts(memberId: string) {
    const assignments = await this.db.query(
      `SELECT mwa.id AS assignment_id, mwa.start_date, wp.id AS plan_id, wp.name, wp.goal, wp.target_days_per_week
       FROM member_workout_assignments mwa
       JOIN workout_plans wp ON wp.id = mwa.plan_id
       WHERE mwa.member_id = $1 AND mwa.is_active = true
       ORDER BY mwa.created_at DESC`,
      [memberId],
    );

    if (assignments.length === 0) return [];

    const planIds = assignments.map((a: any) => a.plan_id);
    const exercisesRows = await this.db.query(
      `SELECT id, plan_id, workout_id, day_of_week, exercise_name, category, sets, reps, weight, description, images, sort_order
       FROM workout_exercises
       WHERE plan_id = ANY($1::uuid[])
       ORDER BY sort_order ASC, exercise_name ASC`,
      [planIds],
    );

    return assignments.map((plan: any) => {
      const planExercises = exercisesRows.filter(
        (ex: any) => ex.plan_id === plan.plan_id,
      );
      const schedule = DAYS_ORDER.map((day) => ({
        day,
        exercises: planExercises
          .filter((ex: any) => ex.day_of_week === day)
          .map((ex: any) => ({
            _id: ex.id,
            workoutId: ex.workout_id,
            exercise: ex.exercise_name,
            name: ex.exercise_name,
            category: ex.category || 'Strength',
            sets: ex.sets || '3',
            reps: ex.reps || '12',
            weight: ex.weight || '--',
            description: ex.description || null,
            images: Array.isArray(ex.images) ? ex.images : [],
          })),
      }));

      return {
        _id: plan.plan_id,
        id: plan.plan_id,
        name: plan.name,
        goal: plan.goal,
        startDate: plan.start_date,
        targetDaysPerWeek: plan.target_days_per_week,
        schedule,
      };
    });
  }

  async getWorkoutLibrary() {
    const rows = await this.db.query(
      `SELECT id, title, category, description, images, sets, reps, duration, calories, difficulty, target_muscle, instructions
       FROM workouts
       ORDER BY created_at ASC`,
    );

    return rows.map((w: any) => ({
      _id: w.id,
      id: w.id,
      title: w.title,
      category: w.category,
      description: w.description,
      images: Array.isArray(w.images) ? w.images : [],
      sets: w.sets,
      reps: w.reps,
      duration: w.duration,
      calories: w.calories,
      difficulty: w.difficulty,
      targetMuscle: w.target_muscle,
      instructions: Array.isArray(w.instructions) ? w.instructions : [],
    }));
  }

  async getWorkoutById(id: string) {
    const uuidRegex =
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException('Workout not found');
    }

    const rows = await this.db.query(
      `SELECT id, title, category, description, images, sets, reps, duration, calories, difficulty, target_muscle, instructions
       FROM workouts
       WHERE id = $1
       LIMIT 1`,
      [id],
    );

    if (rows.length === 0) {
      throw new NotFoundException('Workout not found');
    }

    const w = rows[0];
    return {
      _id: w.id,
      id: w.id,
      title: w.title,
      category: w.category,
      description: w.description,
      images: Array.isArray(w.images) ? w.images : [],
      sets: w.sets,
      reps: w.reps,
      duration: w.duration,
      calories: w.calories,
      difficulty: w.difficulty,
      targetMuscle: w.target_muscle,
      instructions: Array.isArray(w.instructions) ? w.instructions : [],
    };
  }

  async getWorkoutStatus(memberId: string, workoutId?: string) {
    let planId = workoutId;
    if (!planId) {
      const active = await this.db.query(
        `SELECT plan_id FROM member_workout_assignments
         WHERE member_id = $1 AND is_active = true
         ORDER BY created_at DESC LIMIT 1`,
        [memberId],
      );
      planId = active[0]?.plan_id;
    }

    if (!planId) {
      return { completed: false, completedDays: [] };
    }

    const logs = await this.db.query(
      `SELECT DISTINCT day_of_week
       FROM member_workout_logs
       WHERE member_id = $1
         AND plan_id = $2
         AND logged_date >= date_trunc('week', CURRENT_DATE)::date`,
      [memberId, planId],
    );

    const completedDays = logs.map((l: any) => l.day_of_week);
    return {
      completed: completedDays.length > 0,
      completedDays,
    };
  }

  async getWorkoutStats(memberId: string) {
    const assignments = await this.db.query(
      `SELECT mwa.plan_id, wp.target_days_per_week
       FROM member_workout_assignments mwa
       JOIN workout_plans wp ON wp.id = mwa.plan_id
       WHERE mwa.member_id = $1 AND mwa.is_active = true
       ORDER BY mwa.created_at DESC
       LIMIT 1`,
      [memberId],
    );

    const activePlan = assignments[0] || null;
    const target = activePlan?.target_days_per_week || 5;
    const activeWorkoutId = activePlan?.plan_id || null;

    let completions = 0;
    let todayType = 'Rest';

    if (activeWorkoutId) {
      const logsRes = await this.db.query(
        `SELECT COUNT(DISTINCT day_of_week)::int AS cnt
         FROM member_workout_logs
         WHERE member_id = $1
           AND plan_id = $2
           AND logged_date >= date_trunc('week', CURRENT_DATE)::date`,
        [memberId, activeWorkoutId],
      );
      completions = logsRes[0]?.cnt ?? 0;

      const dayNames = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ];
      const todayName = dayNames[new Date().getDay()];
      const exRes = await this.db.query(
        `SELECT category FROM workout_exercises
         WHERE plan_id = $1 AND day_of_week = $2
         ORDER BY sort_order ASC LIMIT 1`,
        [activeWorkoutId, todayName],
      );
      if (exRes.length > 0 && exRes[0].category) {
        todayType = exRes[0].category;
      }
    }

    const progress =
      target > 0 ? Math.min(100, Math.round((completions / target) * 100)) : 0;

    return {
      progress,
      completions,
      target,
      todayType,
      activeWorkoutId,
    };
  }

  async logWorkout(memberId: string, dto: LogWorkoutDto) {
    const existing = await this.db.query(
      `SELECT id FROM member_workout_logs
       WHERE member_id = $1 AND plan_id = $2 AND day_of_week = $3 AND logged_date = CURRENT_DATE
       LIMIT 1`,
      [memberId, dto.workoutId, dto.day],
    );

    if (existing.length > 0) {
      const updated = await this.db.query(
        `UPDATE member_workout_logs
         SET completed_exercises = $1::jsonb
         WHERE id = $2
         RETURNING id, plan_id, day_of_week, completed_exercises, logged_date`,
        [JSON.stringify(dto.completedExercises || []), existing[0].id],
      );
      return { success: true, log: updated[0] };
    }

    const inserted = await this.db.query(
      `INSERT INTO member_workout_logs (member_id, plan_id, day_of_week, completed_exercises, logged_date)
       VALUES ($1, $2, $3, $4::jsonb, CURRENT_DATE)
       RETURNING id, plan_id, day_of_week, completed_exercises, logged_date`,
      [
        memberId,
        dto.workoutId,
        dto.day,
        JSON.stringify(dto.completedExercises || []),
      ],
    );
    return { success: true, log: inserted[0] };
  }
}
