import { describe, expect, test } from 'bun:test';
import { globalErrorHandler } from '../../src/middlewares/errorHandler';
import { NotFoundError } from '../../src/utils/errors';
import { z } from 'zod';

describe('Middleware: errorHandler.ts', () => {
  test('globalErrorHandler handles AppError and returns correct JSON payload & HTTP status', () => {
    let payload: any;
    let code: number = 0;
    const mockContext: any = {
      json: (data: any, status: number) => {
        payload = data;
        code = status;
        return { data, status };
      },
    };

    const notFoundErr = new NotFoundError('Project missing');
    globalErrorHandler(notFoundErr, mockContext);

    expect(code).toBe(404);
    expect(payload.error).toBe('NOT_FOUND');
    expect(payload.message).toBe('Project missing');
  });

  test('globalErrorHandler handles ZodError and returns 400 Bad Request with field details', () => {
    let payload: any;
    let code: number = 0;
    const mockContext: any = {
      json: (data: any, status: number) => {
        payload = data;
        code = status;
        return { data, status };
      },
    };

    const schema = z.object({ email: z.string().email() });
    const parseResult = schema.safeParse({ email: 'invalid-email' });
    if (!parseResult.success) {
      globalErrorHandler(parseResult.error, mockContext);
    }

    expect(code).toBe(400);
    expect(payload.error).toBe('VALIDATION_ERROR');
    expect(payload.message).toBe('Validation failed');
    expect(payload.details).toBeDefined();
  });
});
