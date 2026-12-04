import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class MemberWaterService {
  constructor(private readonly db: DatabaseService) {}

  async getTodayWaterIntake(memberId: string) {
    const rows = await this.db.query(
      `SELECT glasses, target, log_date
       FROM water_intake_logs
       WHERE member_id = $1 AND log_date = CURRENT_DATE
       LIMIT 1`,
      [memberId],
    );

    if (rows.length === 0) {
      return {
        glasses: 0,
        target: 8,
        date: new Date().toISOString().slice(0, 10),
      };
    }

    return {
      glasses: rows[0].glasses,
      target: rows[0].target,
      date: rows[0].log_date,
    };
  }

  async upsertWaterIntake(memberId: string, glasses: number, target = 8) {
    const rows = await this.db.query(
      `INSERT INTO water_intake_logs (member_id, log_date, glasses, target, updated_at)
       VALUES ($1, CURRENT_DATE, $2, $3, NOW())
       ON CONFLICT (member_id, log_date)
       DO UPDATE SET
         glasses = EXCLUDED.glasses,
         target = EXCLUDED.target,
         updated_at = NOW()
       RETURNING glasses, target, log_date`,
      [memberId, glasses, target],
    );

    return {
      glasses: rows[0].glasses,
      target: rows[0].target,
      date: rows[0].log_date,
    };
  }
}
