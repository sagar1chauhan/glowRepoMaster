import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { UpdateMemberProfileDto } from './dto/member-profile.dto';

export interface UploadedPhotoFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Injectable()
export class MemberProfileService {
  constructor(private readonly db: DatabaseService) {}

  private mapProfile(m: any) {
    const parts = (m.name || '').trim().split(/\s+/);
    const firstName = m.first_name || parts[0] || 'Member';
    const lastName =
      m.last_name !== null && m.last_name !== undefined
        ? m.last_name
        : parts.slice(1).join(' ') || '';

    return {
      id: m.id,
      memberId: m.member_code || m.id.slice(0, 8).toUpperCase(),
      firstName,
      lastName,
      name: m.name,
      mobile: m.phone,
      email: m.email || '',
      weight: m.weight !== null && m.weight !== undefined ? Number(m.weight) : null,
      height: m.height !== null && m.height !== undefined ? Number(m.height) : null,
      age: m.age !== null && m.age !== undefined ? Number(m.age) : null,
      photo: m.photo || null,
      endDate: m.membership_expiry || null,
      status: m.status,
      gymId: m.gym_id,
      role: 'member',
    };
  }

  async getProfile(memberId: string) {
    const rows = await this.db.query(
      'SELECT * FROM members WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
      [memberId],
    );
    if (rows.length === 0) {
      throw new NotFoundException('Member profile not found');
    }
    return this.mapProfile(rows[0]);
  }

  async updateProfile(
    memberId: string,
    dto: UpdateMemberProfileDto,
    photoFile?: UploadedPhotoFile,
  ) {
    const fields: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (dto.name !== undefined && dto.name.trim()) {
      const parts = dto.name.trim().split(/\s+/);
      fields.push(`name = $${idx++}`);
      params.push(dto.name.trim());
      fields.push(`first_name = $${idx++}`);
      params.push(parts[0] || 'Member');
      fields.push(`last_name = $${idx++}`);
      params.push(parts.slice(1).join(' ') || '');
    } else {
      if (dto.firstName !== undefined) {
        fields.push(`first_name = $${idx++}`);
        params.push(dto.firstName.trim());
      }
      if (dto.lastName !== undefined) {
        fields.push(`last_name = $${idx++}`);
        params.push(dto.lastName.trim());
      }
    }

    if (dto.weight !== undefined) {
      fields.push(`weight = $${idx++}`);
      params.push(dto.weight);
    }
    if (dto.height !== undefined) {
      fields.push(`height = $${idx++}`);
      params.push(dto.height);
    }
    if (dto.age !== undefined) {
      fields.push(`age = $${idx++}`);
      params.push(dto.age);
    }

    if (photoFile) {
      if (!photoFile.mimetype.startsWith('image/')) {
        throw new BadRequestException('Only image files are allowed for profile photo');
      }
      if (photoFile.size > 2 * 1024 * 1024) {
        throw new BadRequestException('Profile photo must be under 2 MB');
      }
      const dataUri = `data:${photoFile.mimetype};base64,${photoFile.buffer.toString('base64')}`;
      fields.push(`photo = $${idx++}`);
      params.push(dataUri);
    }

    if (fields.length === 0) {
      return this.getProfile(memberId);
    }

    params.push(memberId);
    const updated = await this.db.query(
      `UPDATE members SET ${fields.join(', ')}
       WHERE id = $${idx} AND deleted_at IS NULL
       RETURNING *`,
      params,
    );
    if (updated.length === 0) {
      throw new NotFoundException('Member profile not found');
    }

    return this.mapProfile(updated[0]);
  }

  async deleteAccount(memberId: string) {
    await this.db.query(
      `UPDATE member_refresh_tokens SET revoked_at = NOW() WHERE member_id = $1 AND revoked_at IS NULL`,
      [memberId],
    );
    const rows = await this.db.query(
      `UPDATE members SET deleted_at = NOW(), status = 'DELETED'
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [memberId],
    );
    if (rows.length === 0) {
      throw new NotFoundException('Member account not found');
    }
    return { success: true, message: 'Account deleted successfully' };
  }
}
