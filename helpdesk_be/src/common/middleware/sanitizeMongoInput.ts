import type { NextFunction, Request, Response } from 'express';

export function sanitizeMongoInput(request: Request, _response: Response, next: NextFunction): void {
  sanitizeValue(request.body);
  sanitizeValue(request.params);
  sanitizeValue(request.query);
  next();
}

function sanitizeValue(value: unknown): void {
  if (!value || typeof value !== 'object') {
    return;
  }
  if (Array.isArray(value)) {
    value.forEach(sanitizeValue);
    return;
  }
  const record = value as Record<string, unknown>;
  Object.keys(record).forEach((key) => {
    if (key.includes('$') || key.includes('.')) {
      delete record[key];
      return;
    }
    sanitizeValue(record[key]);
  });
}
