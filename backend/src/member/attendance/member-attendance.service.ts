import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class MemberAttendanceService {
  constructor(private readonly db: DatabaseService) {}

  private async getActiveMemberOrThrow(memberId: string) {
    const rows = await this.db.query(
      'SELECT id, gym_id, status, membership_expiry FROM members WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
      [memberId],
    );
    if (rows.length === 0) {
      throw new NotFoundException('Member not found');
    }
    return rows[0];
  }

  private assertMembershipNotExpired(member: any) {
    const isExpiredStatus =
      String(member.status || '').toUpperCase() === 'EXPIRED';
    const isPastExpiry =
      member.membership_expiry &&
      new Date(member.membership_expiry).getTime() <
        new Date().setHours(0, 0, 0, 0);

    if (isExpiredStatus || isPastExpiry) {
      throw new BadRequestException({
        success: false,
        type: 'expired',
        message: 'Your gym membership has expired. Please renew at the front desk.',
      });
    }
  }

  private async resolveGymId(
    memberGymId: string,
    providedGymId?: string,
  ): Promise<string> {
    const uuidRegex =
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

    if (providedGymId && uuidRegex.test(providedGymId)) {
      const gyms = await this.db.query('SELECT id FROM gyms WHERE id = $1 LIMIT 1', [
        providedGymId,
      ]);
      if (gyms.length > 0) return gyms[0].id;
    }

    // Also allow friendly gate codes like GLOWREPGYM_MAIN_GATE or gym name match -> fallback to member's home gym
    if (memberGymId) return memberGymId;

    const fallback = await this.db.query('SELECT id FROM gyms LIMIT 1');
    if (fallback.length === 0) {
      throw new BadRequestException('No gym branch configured');
    }
    return fallback[0].id;
  }

  async scan(memberId: string, gymIdInput?: string) {
    const member = await this.getActiveMemberOrThrow(memberId);
    this.assertMembershipNotExpired(member);

    if (
      gymIdInput !== undefined &&
      gymIdInput.trim() === ''
    ) {
      throw new BadRequestException('Invalid QR or Gym ID');
    }

    // Check if there is an open session today (checked in, not yet checked out)
    const openSessions = await this.db.query(
      `SELECT id, check_in_time
       FROM attendance
       WHERE member_id = $1
         AND DATE(check_in_time AT TIME ZONE 'UTC') = CURRENT_DATE
         AND check_out_time IS NULL
       ORDER BY check_in_time DESC
       LIMIT 1`,
      [memberId],
    );

    if (openSessions.length > 0) {
      return this.checkOut(memberId, openSessions[0].id);
    }

    return this.checkIn(memberId, gymIdInput);
  }

  async checkIn(memberId: string, gymIdInput?: string) {
    const member = await this.getActiveMemberOrThrow(memberId);
    this.assertMembershipNotExpired(member);

    const openSessions = await this.db.query(
      `SELECT id, check_in_time
       FROM attendance
       WHERE member_id = $1
         AND DATE(check_in_time AT TIME ZONE 'UTC') = CURRENT_DATE
         AND check_out_time IS NULL
       ORDER BY check_in_time DESC
       LIMIT 1`,
      [memberId],
    );

    if (openSessions.length > 0) {
      return {
        success: true,
        type: 'checkin',
        message: 'Already Checked In for Today',
        record: {
          id: openSessions[0].id,
          checkIn: openSessions[0].check_in_time,
          checkOut: null,
          status: 'Present',
        },
      };
    }

    const resolvedGymId = await this.resolveGymId(member.gym_id, gymIdInput);
    const rows = await this.db.query(
      `INSERT INTO attendance (gym_id, member_id, status)
       VALUES ($1, $2, 'Present')
       RETURNING id, check_in_time, check_out_time, duration_minutes, status`,
      [resolvedGymId, memberId],
    );

    return {
      success: true,
      type: 'checkin',
      message: 'Checked In Successfully!',
      record: {
        id: rows[0].id,
        checkIn: rows[0].check_in_time,
        checkOut: rows[0].check_out_time,
        durationMinutes: rows[0].duration_minutes,
        status: rows[0].status,
      },
    };
  }

  async checkOut(memberId: string, openAttendanceId?: string) {
    let targetId = openAttendanceId;
    if (!targetId) {
      const openRows = await this.db.query(
        `SELECT id
         FROM attendance
         WHERE member_id = $1 AND check_out_time IS NULL
         ORDER BY check_in_time DESC
         LIMIT 1`,
        [memberId],
      );
      if (openRows.length === 0) {
        throw new BadRequestException('No active check-in session found to check out');
      }
      targetId = openRows[0].id;
    }

    const rows = await this.db.query(
      `UPDATE attendance
       SET check_out_time = NOW(),
           duration_minutes = GREATEST(1, ROUND(EXTRACT(EPOCH FROM (NOW() - check_in_time)) / 60))::int,
           status = 'Present'
       WHERE id = $1 AND member_id = $2
       RETURNING id, check_in_time, check_out_time, duration_minutes, status`,
      [targetId, memberId],
    );

    return {
      success: true,
      type: 'checkout',
      message: 'Checked Out Successfully!',
      record: {
        id: rows[0].id,
        checkIn: rows[0].check_in_time,
        checkOut: rows[0].check_out_time,
        durationMinutes: rows[0].duration_minutes,
        status: rows[0].status,
      },
    };
  }

  async getHistory(memberId: string) {
    const rows = await this.db.query(
      `SELECT id, check_in_time, check_out_time, duration_minutes, COALESCE(status, 'Present') AS status
       FROM attendance
       WHERE member_id = $1
       ORDER BY check_in_time DESC
       LIMIT 120`,
      [memberId],
    );

    return rows.map((r: any) => ({
      id: r.id,
      date: r.check_in_time,
      checkIn: r.check_in_time,
      checkOut: r.check_out_time,
      durationMinutes: r.duration_minutes,
      status: r.status || 'Present',
    }));
  }

  async getToday(memberId: string) {
    const rows = await this.db.query(
      `SELECT id, check_in_time, check_out_time, duration_minutes, COALESCE(status, 'Present') AS status
       FROM attendance
       WHERE member_id = $1
         AND DATE(check_in_time AT TIME ZONE 'UTC') = CURRENT_DATE
       ORDER BY check_in_time DESC
       LIMIT 1`,
      [memberId],
    );

    if (rows.length === 0) {
      return {
        isPresent: false,
        isSessionActive: false,
        checkIn: null,
        checkOut: null,
        status: null,
      };
    }

    const latest = rows[0];
    return {
      id: latest.id,
      isPresent: true,
      isSessionActive: latest.check_out_time === null,
      checkIn: latest.check_in_time,
      checkOut: latest.check_out_time,
      durationMinutes: latest.duration_minutes,
      status: latest.status,
    };
  }

  async getStats(memberId: string) {
    const member = await this.getActiveMemberOrThrow(memberId);
    const [totals, todayCounts, activeInGymCounts, activeTrainersCounts, todayMe] =
      await Promise.all([
        this.db.query(
          `SELECT
             COUNT(*)::int AS total_members,
             COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active_members
           FROM members
           WHERE gym_id = $1 AND deleted_at IS NULL`,
          [member.gym_id],
        ),
        this.db.query(
          `SELECT COUNT(DISTINCT member_id)::int AS today_attendance
           FROM attendance
           WHERE gym_id = $1 AND DATE(check_in_time AT TIME ZONE 'UTC') = CURRENT_DATE`,
          [member.gym_id],
        ),
        this.db.query(
          `SELECT COUNT(DISTINCT member_id)::int AS active_in_gym
           FROM attendance
           WHERE gym_id = $1
             AND DATE(check_in_time AT TIME ZONE 'UTC') = CURRENT_DATE
             AND check_out_time IS NULL`,
          [member.gym_id],
        ),
        this.db.query(
          `SELECT COUNT(*)::int AS active_trainers
           FROM trainers
           WHERE (gym_id = $1 OR gym_id IS NULL) AND is_present = true`,
          [member.gym_id],
        ),
        this.getToday(memberId),
      ]);

    return {
      totalMembers: totals[0]?.total_members ?? 0,
      activeMembers: totals[0]?.active_members ?? 0,
      todayAttendance: todayCounts[0]?.today_attendance ?? 0,
      activeInGym: activeInGymCounts[0]?.active_in_gym ?? 0,
      activeTrainers: activeTrainersCounts[0]?.active_trainers ?? 0,
      userStatus: {
        isPresent: todayMe.isPresent,
        isSessionActive: todayMe.isSessionActive,
        type: todayMe.isPresent
          ? todayMe.isSessionActive
            ? 'checkin'
            : 'checkout'
          : null,
      },
    };
  }
}
