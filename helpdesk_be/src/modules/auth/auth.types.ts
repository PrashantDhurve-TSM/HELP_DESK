import type { AuthUser } from '@helpdesk/shared';

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface AccessTokenPayload {
  sub: string;
  role: AuthUser['role'];
  teamId?: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
}
