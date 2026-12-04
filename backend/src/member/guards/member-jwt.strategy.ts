import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

export interface MemberJwtPayload {
  sub: string;
  id: string;
  role: 'MEMBER';
  aud: string;
  gym_id?: string;
  city_id?: string;
  phone: string;
}

export function resolveMemberJwtSecret(configService: ConfigService): string {
  return (
    configService.get<string>('MEMBER_JWT_SECRET') ||
    `${configService.get<string>('JWT_SECRET') || 'fallback-secret'}:member-scope`
  );
}

@Injectable()
export class MemberJwtStrategy extends PassportStrategy(Strategy, 'member-jwt') {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: resolveMemberJwtSecret(configService),
      audience: 'glowrep-member',
    });
  }

  async validate(payload: MemberJwtPayload): Promise<MemberJwtPayload> {
    if (!payload || payload.role !== 'MEMBER' || !payload.sub) {
      throw new UnauthorizedException('Member token required');
    }
    return {
      sub: payload.sub,
      id: payload.sub,
      role: 'MEMBER',
      aud: payload.aud,
      gym_id: payload.gym_id,
      city_id: payload.city_id,
      phone: payload.phone,
    };
  }
}
