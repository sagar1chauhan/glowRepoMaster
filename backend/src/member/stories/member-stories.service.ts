import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class MemberStoriesService {
  constructor(private readonly db: DatabaseService) {}

  async getStories(gymId?: string) {
    const rows = await this.db.query(
      `SELECT
         ts.id,
         ts.title,
         ts.before_image,
         ts.after_image,
         ts.duration,
         ts.description,
         ts.member_name,
         ts.created_at,
         t.first_name AS trainer_first_name,
         t.last_name AS trainer_last_name,
         t.photo AS trainer_photo
       FROM trainer_stories ts
       LEFT JOIN trainers t ON t.id = ts.trainer_id
       WHERE ($1::uuid IS NULL OR ts.gym_id IS NULL OR ts.gym_id = $1::uuid)
       ORDER BY ts.created_at DESC`,
      [gymId || null],
    );

    return rows.map((r: any) => ({
      _id: r.id,
      id: r.id,
      title: r.title,
      beforeImage: r.before_image,
      afterImage: r.after_image,
      duration: r.duration,
      description: r.description,
      memberName: r.member_name,
      trainerId: r.trainer_first_name
        ? {
            firstName: r.trainer_first_name,
            lastName: r.trainer_last_name,
            photo: r.trainer_photo,
          }
        : null,
    }));
  }

  async getPresentTrainers(gymId?: string) {
    const rows = await this.db.query(
      `SELECT id, first_name, last_name, photo, experience, gym_activities
       FROM trainers
       WHERE is_present = true
         AND ($1::uuid IS NULL OR gym_id IS NULL OR gym_id = $1::uuid)
       ORDER BY first_name ASC`,
      [gymId || null],
    );

    return rows.map((t: any) => ({
      _id: t.id,
      id: t.id,
      firstName: t.first_name,
      lastName: t.last_name,
      photo: t.photo,
      experience: t.experience ?? 0,
      gymActivities: Array.isArray(t.gym_activities) ? t.gym_activities : [],
    }));
  }
}
