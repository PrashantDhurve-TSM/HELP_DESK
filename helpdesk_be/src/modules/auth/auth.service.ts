import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ErrorCode, type AuthUser, type LoginInput } from '@helpdesk/shared';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { HydratedDocument } from 'mongoose';
import { AppException } from '../../common/exceptions/AppException.js';
import { UsersRepository } from '../users/repositories/users.repository.js';
import { User } from '../users/schemas/user.schema.js';
import { ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL_DAYS } from './auth.constants.js';
import type { AccessTokenPayload, AuthSession, RefreshTokenPayload } from './auth.types.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(input: LoginInput): Promise<AuthSession> {
    const user = await this.users.findByEmail(input.email);
    if (!user || !user.isActive) {
      throw this.invalidCredentials();
    }

    return this.createSession(user);
  }

  async refresh(refreshToken?: string): Promise<AuthSession> {
    if (!refreshToken) {
      throw this.invalidCredentials();
    }

    const payload = await this.verifyRefreshToken(refreshToken);
    const user = await this.users.findAuthUserById(payload.sub);
    if (!user || !user.isActive || !this.matchesRefreshToken(user, payload.tokenId)) {
      throw this.invalidCredentials();
    }

    return this.createSession(user);
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) {
      return;
    }

    try {
      const payload = await this.verifyRefreshToken(refreshToken);
      await this.users.updateById(payload.sub, {
        $unset: { refreshTokenHash: 1, refreshExpiresAt: 1 },
      });
    } catch {
      return;
    }
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.users.findAuthUserById(userId);
    if (!user || !user.isActive) {
      throw this.invalidCredentials();
    }
    return this.toAuthUser(user);
  }

  private async createSession(user: HydratedDocument<User>): Promise<AuthSession> {
    const userId = user._id.toString();
    const accessPayload: AccessTokenPayload = {
      sub: userId,
      role: user.role,
      ...(user.team ? { teamId: user.team.toString() } : {}),
    };
    const tokenId = randomBytes(24).toString('base64url');
    const refreshPayload: RefreshTokenPayload = {
      sub: userId,
      tokenId,
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TOKEN_TTL,
      }),
      this.jwt.signAsync(refreshPayload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: `${REFRESH_TOKEN_TTL_DAYS}d`,
      }),
    ]);
    await this.users.updateById(userId, {
      $set: {
        refreshTokenHash: this.hashRefreshToken(tokenId),
        refreshExpiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
      },
    });

    return {
      user: this.toAuthUser(user),
      accessToken,
      refreshToken,
    };
  }

  private async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      return await this.jwt.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw this.invalidCredentials();
    }
  }

  private matchesRefreshToken(user: User, tokenId: string): boolean {
    if (!user.refreshTokenHash || !user.refreshExpiresAt || user.refreshExpiresAt <= new Date()) {
      return false;
    }
    const stored = Buffer.from(user.refreshTokenHash, 'hex');
    const candidate = Buffer.from(this.hashRefreshToken(tokenId), 'hex');
    return stored.length === candidate.length && timingSafeEqual(stored, candidate);
  }

  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private toAuthUser(user: HydratedDocument<User>): AuthUser {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.team ? { teamId: user.team.toString() } : {}),
    };
  }

  private invalidCredentials(): AppException {
    return new AppException(ErrorCode.UNAUTHORIZED, 'Invalid email', 401);
  }
}
