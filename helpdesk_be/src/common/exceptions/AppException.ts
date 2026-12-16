import { HttpException, type HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '@helpdesk/shared';

export class AppException extends HttpException {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
    public readonly details?: unknown,
  ) {
    super(message, status);
  }
}
