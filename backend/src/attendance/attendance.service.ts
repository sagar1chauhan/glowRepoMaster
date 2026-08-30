import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService, TenantContext } from '../database/database.service';

@Injectable()
export class AttendanceService {
  constructor(private readonly db: DatabaseService) {}

  async checkin(context: TenantContext, data: { member_id: string; gym_id?: string }) {
    let resolvedMemberId = data.member_id;

    // Check if the input is not a UUID (i.e. it's a phone number or short ID)
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(resolvedMemberId)) {
      // Try to find the member by phone number
      const memberQuery = `SELECT id FROM members WHERE phone = $1 LIMIT 1`;
      const members = await this.db.queryWithContext(memberQuery, [resolvedMemberId], context);
      
      if (!members || members.length === 0) {
        throw new NotFoundException('Member not found with this phone number');
      }
      resolvedMemberId = members[0].id;
    }

    const query = `
      INSERT INTO attendance (member_id, gym_id)
      VALUES ($1, $2)
      RETURNING *
    `;
    const params = [
      resolvedMemberId,
      data.gym_id || context.gym_id
    ];
    const result = await this.db.queryWithContext(query, params, context);
    return result[0];
  }

  async getTodayCount(context: TenantContext) {
    const query = `
      SELECT COUNT(*) as count 
      FROM attendance 
      WHERE DATE(check_in_time) = CURRENT_DATE
    `;
    const result = await this.db.queryWithContext(query, [], context);
    return { count: parseInt(result[0].count, 10) };
  }
}
