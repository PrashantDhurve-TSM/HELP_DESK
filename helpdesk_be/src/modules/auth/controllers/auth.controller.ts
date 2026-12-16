import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { emptySchema, loginSchema } from '@helpdesk/shared';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { AuthService } from '../auth.service.js';
import { REFRESH_COOKIE_NAME, REFRESH_TOKEN_TTL_DAYS } from '../auth.constants.js';

interface RequestWithCookies extends Request {
  cookies: Record<string, string>;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: { email: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.auth.login(body);
    this.setRefreshCookie(response, session.refreshToken);
    return { user: session.user, accessToken: session.accessToken };
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Req() request: RequestWithCookies,
    @Body(new ZodValidationPipe(emptySchema)) _body: undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.auth.refresh(request.cookies?.[REFRESH_COOKIE_NAME]);
    this.setRefreshCookie(response, session.refreshToken);
    return { user: session.user, accessToken: session.accessToken };
  }

  @Public()
  @Post('logout')
  async logout(
    @Req() request: RequestWithCookies,
    @Body(new ZodValidationPipe(emptySchema)) _body: undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(request.cookies?.[REFRESH_COOKIE_NAME]);
    response.clearCookie(REFRESH_COOKIE_NAME, this.cookieOptions());
    return { loggedOut: true };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.id);
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE_NAME, token, {
      ...this.cookieOptions(),
      maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    });
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.getOrThrow<boolean>('COOKIE_SECURE'),
      sameSite: 'strict' as const,
      path: '/api/v1/auth',
    };
  }
}
