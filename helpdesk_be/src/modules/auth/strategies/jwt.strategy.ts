import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import type { AccessTokenPayload } from '../auth.types.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly users: UsersRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
    const user = await this.users.findAuthUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new Error('Invalid access token');
    }
    return {
      id: user.id,
      role: user.role,
      ...(user.team ? { teamId: user.team.toString() } : {}),
    };
  }
}
