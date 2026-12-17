import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { ErrorCode } from '@helpdesk/shared';
import { AppException } from '../../common/exceptions/AppException.js';

export interface ApprovalLinkToken {
  /** The ticket this link decides. */
  ticket: string;
  /** Opaque single-use id tied to the approval notification. */
  tokenId: string;
  /** Who is allowed to act on the link (the approver, or an admin). */
  actor: string;
}

// Q5/A6: HMAC-signed, expiring, single-use approval links. The email carries a
// URL the approver can open; the decision endpoint verifies the JWT, requires
// the token to still exist on the notification, and marks it used so it can
// never be replayed.
@Injectable()
export class ApprovalLinkService {
  private readonly logger = new Logger(ApprovalLinkService.name);
  /** 15-minute TTL per the decision. */
  private readonly ttlSeconds = 15 * 60;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  sign(token: ApprovalLinkToken): string {
    return this.jwt.sign(token, {
      secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: this.ttlSeconds,
    });
  }

  toLink(token: string): string {
    const base = (this.config.get<string>('APP_BASE_URL') ?? '').replace(/\/$/, '');
    return `${base}/approvals/link?token=${token}`;
  }

  /** Throws 401 when the token is expired/malformed; callers render a friendly page. */
  verify(token: string): ApprovalLinkToken {
    let parsed: ApprovalLinkToken;
    try {
      parsed = this.jwt.verify<ApprovalLinkToken>(token, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      });
      if (!parsed.ticket || !parsed.tokenId || !parsed.actor) {
        throw new Error('malformed token payload');
      }
    } catch (error) {
      this.logger.debug({ err: error }, 'Approval link token rejected (expired or invalid)');
      throw new AppException(ErrorCode.UNAUTHORIZED, 'Approval link expired or is invalid', 401);
    }
    return parsed;
  }
}

export function newTokenId(): string {
  return randomBytes(24).toString('base64url');
}
