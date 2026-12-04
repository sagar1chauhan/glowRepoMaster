import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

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
export class MemberDietService {
  constructor(private readonly db: DatabaseService) {}

  async getDietPlan(memberId: string) {
    const plans = await this.db.query(
      `SELECT id, name, created_at
       FROM diet_plans
       WHERE member_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [memberId],
    );

    if (plans.length === 0) {
      throw new NotFoundException('No diet plan assigned');
    }

    const plan = plans[0];
    const meals = await this.db.query(
      `SELECT id, day_of_week, meal_type, item_name, food_type, timing, quantity, unit, description, calories, protein, carbs, fats
       FROM diet_meals
       WHERE diet_plan_id = $1
       ORDER BY sort_order ASC`,
      [plan.id],
    );

    const weeklyPlan = DAYS_ORDER.map((day) => ({
      day,
      meals: meals
        .filter((m: any) => m.day_of_week === day)
        .map((m: any) => ({
          id: m.id,
          mealType: m.meal_type,
          itemName: m.item_name,
          foodType: m.food_type || 'Veg',
          timing: m.timing || '',
          quantity: m.quantity || '',
          unit: m.unit || '',
          description: m.description || '',
          calories: m.calories ?? null,
          protein: m.protein !== null ? Number(m.protein) : null,
          carbs: m.carbs !== null ? Number(m.carbs) : null,
          fats: m.fats !== null ? Number(m.fats) : null,
        })),
    }));

    return {
      id: plan.id,
      name: plan.name,
      weeklyPlan,
    };
  }

  async getTodayDietPlan(memberId: string) {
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
    try {
      const full = await this.getDietPlan(memberId);
      const dayPlan = full.weeklyPlan.find((d) => d.day === todayName);
      return {
        id: full.id,
        name: full.name,
        day: todayName,
        meals: dayPlan?.meals || [],
      };
    } catch {
      return { day: todayName, name: null, meals: [] };
    }
  }
}
