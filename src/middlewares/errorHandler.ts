import { Context, ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import { AppError, TaskBlockedError } from '../utils/errors.js';

export const globalErrorHandler: ErrorHandler = (err: Error, c: Context) => {
  if (err instanceof TaskBlockedError) {
    return c.json(
      {
        error: err.errorCode,
        message: err.message,
        blockedBy: err.details || [],
      },
      err.statusCode
    );
  }

  if (err instanceof AppError) {
    const payload: Record<string, any> = {
      error: err.errorCode,
      message: err.message,
    };
    if (err.details !== undefined) {
      payload.details = err.details;
    }
    return c.json(payload, err.statusCode);
  }

  if (err instanceof ZodError) {
    return c.json(
      {
        error: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      },
      400
    );
  }

  if (err instanceof HTTPException) {
    return c.json(
      {
        error: 'HTTP_ERROR',
        message: err.message,
      },
      err.status
    );
  }

  console.error('[Unhandled Error]:', err);

  return c.json(
    {
      error: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred',
    },
    500
  );
};
