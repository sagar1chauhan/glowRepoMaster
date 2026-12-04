import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserPayload } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fallback-secret',
    });
  }

  /**
   * The decoded JWT payload is automatically passed here.
   * The returned object is attached to request.user.
   */
  async validate(payload: UserPayload & { aud?: string }): Promise<UserPayload> {
    if (!payload || (payload.role as string) === 'MEMBER' || payload.aud === 'glowrep-member') {
      throw new UnauthorizedException('Staff token required');
    }
    return {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      city_id: payload.city_id,
      gym_id: payload.gym_id,
    };
  }
}
