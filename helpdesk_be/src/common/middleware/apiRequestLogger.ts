import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('API');

export function apiRequestLogger(request: Request, response: Response, next: NextFunction): void {
  logger.log(`${request.method} ${request.originalUrl}`);
  next();
}
