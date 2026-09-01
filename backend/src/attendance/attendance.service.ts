import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService, TenantContext } from '../database/database.service';

@Injectable()
export class AttendanceService {
  constructor(private readonly db: DatabaseService) {}

  async checkin(context: TenantContext, data: { member_id: string; gym_id?: string }) {
    let resolvedMemberId = data.member_id;
    let memberRecord = null;

    // Check if the input is not a UUID (i.e. it's a phone number or short ID)
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    
    if (!uuidRegex.test(resolvedMemberId)) {
      // Try to find the member by phone number
      const memberQuery = `SELECT id, gym_id FROM members WHERE phone = $1 LIMIT 1`;
      const members = await this.db.queryWithContext(memberQuery, [resolvedMemberId], context);
      
      if (!members || members.length === 0) {
        throw new NotFoundException('Member not found with this phone number');
      }
      memberRecord = members[0];
      resolvedMemberId = memberRecord.id;
    } else {
      // It's a UUID, lookup member to get their gym_id
      const memberQuery = `SELECT id, gym_id FROM members WHERE id = $1 LIMIT 1`;
      const members = await this.db.queryWithContext(memberQuery, [resolvedMemberId], context);
      
      if (!members || members.length === 0) {
        throw new NotFoundException('Member not found with this ID');
      }
      memberRecord = members[0];
    }

    let resolvedGymId = data.gym_id;
    if (resolvedGymId && !uuidRegex.test(resolvedGymId)) {
      resolvedGymId = undefined;
    }

    resolvedGymId = resolvedGymId || context.gym_id || memberRecord.gym_id;

    if (!resolvedGymId) {
       throw new Error('Gym ID is missing and could not be resolved');
    }

    const query = `
      INSERT INTO attendance (member_id, gym_id)
      VALUES ($1, $2)
      RETURNING *
    `;
    const params = [
      resolvedMemberId,
      resolvedGymId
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
