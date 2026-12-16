export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export const Messages = {
  HEALTHY: 'Service is healthy',
  NOT_FOUND: 'Resource not found',
  INVALID_REQUEST: 'Request validation failed',
  INTERNAL_ERROR: 'Unexpected server error',
} as const;
