import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ErrorCode, Messages } from '@helpdesk/shared';
import { AppException } from '../exceptions/AppException.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const httpAdapter = this.adapterHost.httpAdapter;
    const context = host.switchToHttp();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const response = this.getResponse(exception, status);
    if (!(exception instanceof HttpException)) {
      this.logger.error({ err: exception }, 'Unhandled request error');
    }
    httpAdapter.reply(context.getResponse(), response, status);
  }

  private getResponse(exception: unknown, status: number): object {
    if (exception instanceof AppException) {
      return {
        success: false,
        error: {
          code: exception.code,
          message: exception.message,
          ...(exception.details === undefined ? {} : { details: exception.details }),
        },
      };
    }

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'object' && 'code' in exceptionResponse) {
        return {
          success: false,
          error: exceptionResponse,
        };
      }
      return {
        success: false,
        error: {
          code: this.getErrorCode(status),
          message: exception.message,
        },
      };
    }

    return {
      success: false,
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: Messages.INTERNAL_ERROR,
      },
    };
  }

  private getErrorCode(status: number): ErrorCode {
    if (status === HttpStatus.BAD_REQUEST) {
      return ErrorCode.VALIDATION_ERROR;
    }
    if (status === HttpStatus.FORBIDDEN) {
      return ErrorCode.FORBIDDEN;
    }
    if (status === HttpStatus.NOT_FOUND) {
      return ErrorCode.NOT_FOUND;
    }
    if (status === HttpStatus.CONFLICT) {
      return ErrorCode.CONFLICT;
    }
    return ErrorCode.UNAUTHORIZED;
  }
}
