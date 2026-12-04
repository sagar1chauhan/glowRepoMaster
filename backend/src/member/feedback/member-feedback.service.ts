import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { CreateMemberFeedbackDto } from './dto/member-feedback.dto';

@Injectable()
export class MemberFeedbackService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(row: any) {
    return {
      _id: row.id,
      id: row.id,
      feedbackId: row.id.slice(0, 8).toUpperCase(),
      type: row.type,
      message: row.message,
      rating: row.rating,
      reply: row.reply || null,
      status: row.status,
      createdAt: row.created_at,
    };
  }

  async getHistory(memberId: string) {
    const rows = await this.db.query(
      `SELECT id, type, message, rating, reply, status, created_at
       FROM member_feedback
       WHERE member_id = $1
       ORDER BY created_at DESC`,
      [memberId],
    );
    return rows.map((r: any) => this.mapRow(r));
  }

  async create(memberId: string, dto: CreateMemberFeedbackDto) {
    const rows = await this.db.query(
      `INSERT INTO member_feedback (member_id, type, message, rating)
       VALUES ($1, $2, $3, $4)
       RETURNING id, type, message, rating, reply, status, created_at`,
      [memberId, dto.type, dto.message.trim(), dto.rating],
    );
    return this.mapRow(rows[0]);
  }
}
