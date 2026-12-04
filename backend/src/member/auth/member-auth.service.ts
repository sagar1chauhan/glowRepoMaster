import {
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { DatabaseService } from '../../database/database.service';
import { resolveMemberJwtSecret } from '../guards/member-jwt.strategy';

const OTP_TTL_MINUTES = 5;
const OTP_RATE_LIMIT_MAX = 5;
const OTP_RATE_LIMIT_WINDOW_MINUTES = 10;
const REFRESH_TTL_DAYS = 30;

@Injectable()
export class MemberAuthService {
  private readonly logger = new Logger(MemberAuthService.name);
  private readonly rateLimitMap = new Map<string, number[]>();

  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private checkRateLimit(phone: string): void {
    const now = Date.now();
    const windowMs = OTP_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;
    const recent = (this.rateLimitMap.get(phone) || []).filter(
      (ts) => now - ts < windowMs,
    );
    if (recent.length >= OTP_RATE_LIMIT_MAX) {
      throw new HttpException(
        'Too many OTP requests. Please wait a few minutes before retrying.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.rateLimitMap.set(phone, recent);
  }

  private getDevOtpIfEnabled(): string | null {
    const isProd = process.env.NODE_ENV === 'production';
    const bypassEnabled = process.env.MEMBER_DEV_OTP_BYPASS === 'true';
    if (!isProd && bypassEnabled) {
      return process.env.MEMBER_DEV_OTP_CODE || '123456';
    }
    return null;
  }

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private splitName(fullName: string): { firstName: string; lastName: string } {
    const parts = (fullName || '').trim().split(/\s+/);
    return {
      firstName: parts[0] || 'Member',
      lastName: parts.slice(1).join(' ') || '',
    };
  }

  private mapMemberPayload(m: any) {
    const { firstName, lastName } =
      m.first_name || m.last_name
        ? { firstName: m.first_name || 'Member', lastName: m.last_name || '' }
        : this.splitName(m.name);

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

  private async issueTokens(member: any) {
    const payload = {
      sub: member.id,
      id: member.id,
      role: 'MEMBER',
      gym_id: member.gym_id,
      city_id: member.city_id,
      phone: member.phone,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: resolveMemberJwtSecret(this.configService),
      expiresIn: '1h',
    });

    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const tokenHash = this.hashToken(rawRefresh);
    const expiresAt = new Date(
      Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    );

    await this.db.query(
      `INSERT INTO member_refresh_tokens (member_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [member.id, tokenHash, expiresAt],
    );

    return {
      token: accessToken,
      refreshToken: rawRefresh,
      ...this.mapMemberPayload(member),
    };
  }

  async registerMember(
    name: string,
    mobile: string,
  ): Promise<{ success: boolean; message: string }> {
    const existing = await this.db.query(
      'SELECT id FROM members WHERE phone = $1 AND deleted_at IS NULL LIMIT 1',
      [mobile],
    );
    if (existing.length === 0) {
      const gyms = await this.db.query('SELECT id, city_id FROM gyms LIMIT 1');
      if (gyms.length > 0) {
        const { firstName, lastName } = this.splitName(name);
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + 30);
        const code = `GLW${mobile.slice(-4)}`;
        await this.db.query(
          `INSERT INTO members (gym_id, city_id, name, first_name, last_name, phone, status, membership_expiry, member_code)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, $8)`,
          [gyms[0].id, gyms[0].city_id, name.trim(), firstName, lastName, mobile, expiry, code],
        );
      }
    }
    return this.sendOtp(mobile);
  }

  async sendOtp(
    mobile: string,
    name?: string,
  ): Promise<{ success: boolean; message: string }> {
    this.checkRateLimit(mobile);

    if (name) {
      return this.registerMember(name, mobile);
    }

    const members = await this.db.query(
      'SELECT id, phone FROM members WHERE phone = $1 AND deleted_at IS NULL LIMIT 1',
      [mobile],
    );

    if (members.length > 0) {
      const devOtp = this.getDevOtpIfEnabled();
      const otpCode =
        devOtp || Math.floor(100000 + Math.random() * 900000).toString();
      const otpHash = await bcrypt.hash(otpCode, 10);
      const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

      // Invalidate previous unused OTPs for this phone
      await this.db.query(
        'UPDATE member_otp SET used_at = NOW() WHERE phone = $1 AND used_at IS NULL',
        [mobile],
      );

      await this.db.query(
        `INSERT INTO member_otp (phone, otp_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [mobile, otpHash, expiresAt],
      );

      if (devOtp) {
        this.logger.warn(
          `[DEV-ONLY OTP BYPASS] OTP generated for ${mobile}: ${otpCode}`,
        );
      } else {
        // Production hook: integrate MSG91 / SMS provider here
        this.logger.log(`OTP queued for member phone ending in ${mobile.slice(-4)}`);
      }
    }

    // No user enumeration: always return identical response
    return {
      success: true,
      message:
        'If this mobile number is registered, a verification OTP has been sent.',
    };
  }

  async verifyOtp(mobile: string, otp: string) {
    const otpRows = await this.db.query(
      `SELECT id, otp_hash, expires_at, attempts
       FROM member_otp
       WHERE phone = $1 AND used_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [mobile],
    );

    if (otpRows.length === 0) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const record = otpRows[0];
    if (new Date(record.expires_at).getTime() < Date.now()) {
      await this.db.query('UPDATE member_otp SET used_at = NOW() WHERE id = $1', [
        record.id,
      ]);
      throw new UnauthorizedException('OTP has expired. Please request a new one.');
    }

    if (record.attempts >= 5) {
      await this.db.query('UPDATE member_otp SET used_at = NOW() WHERE id = $1', [
        record.id,
      ]);
      throw new UnauthorizedException('Maximum OTP attempts exceeded.');
    }

    const isMatch = await bcrypt.compare(otp, record.otp_hash);
    if (!isMatch) {
      await this.db.query(
        'UPDATE member_otp SET attempts = attempts + 1 WHERE id = $1',
        [record.id],
      );
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    // Single-use: mark consumed atomically before issuing tokens
    const updated = await this.db.query(
      `UPDATE member_otp SET used_at = NOW()
       WHERE id = $1 AND used_at IS NULL
       RETURNING id`,
      [record.id],
    );
    if (updated.length === 0) {
      throw new UnauthorizedException('OTP has already been used');
    }

    const members = await this.db.query(
      'SELECT * FROM members WHERE phone = $1 AND deleted_at IS NULL LIMIT 1',
      [mobile],
    );
    if (members.length === 0) {
      throw new UnauthorizedException('Member account not found');
    }

    return this.issueTokens(members[0]);
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const rows = await this.db.query(
      `SELECT rt.id AS token_id, rt.member_id, rt.expires_at, rt.revoked_at, m.*
       FROM member_refresh_tokens rt
       JOIN members m ON m.id = rt.member_id
       WHERE rt.token_hash = $1 AND m.deleted_at IS NULL
       LIMIT 1`,
      [tokenHash],
    );

    if (rows.length === 0) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const record = rows[0];
    if (
      record.revoked_at ||
      new Date(record.expires_at).getTime() < Date.now()
    ) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }

    // Rotate refresh token
    await this.db.query(
      'UPDATE member_refresh_tokens SET revoked_at = NOW() WHERE id = $1',
      [record.token_id],
    );

    return this.issueTokens(record);
  }

  async logout(memberId: string) {
    await this.db.query(
      'UPDATE member_refresh_tokens SET revoked_at = NOW() WHERE member_id = $1 AND revoked_at IS NULL',
      [memberId],
    );
    return { success: true, message: 'Logged out successfully' };
  }

  async getMe(memberId: string) {
    const rows = await this.db.query(
      'SELECT * FROM members WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
      [memberId],
    );
    if (rows.length === 0) {
      throw new UnauthorizedException('Member account not found');
    }
    return this.mapMemberPayload(rows[0]);
  }
}
