import { describe, expect, test } from 'bun:test';
import {
  AppError,
  NotFoundError,
  ForbiddenError,
  BadRequestError,
  ConcurrencyConflictError,
  TaskBlockedError,
} from '../../src/utils/errors';

describe('Util: errors.ts', () => {
  test('Custom AppError subclasses throw correct status codes and payloads', () => {
    const notFound = new NotFoundError('Project missing');
    expect(notFound.statusCode).toBe(404);
    expect(notFound.errorCode).toBe('NOT_FOUND');

    const forbidden = new ForbiddenError('Access denied');
    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.errorCode).toBe('FORBIDDEN');

    const badRequest = new BadRequestError('Invalid input');
    expect(badRequest.statusCode).toBe(400);
    expect(badRequest.errorCode).toBe('BAD_REQUEST');

    const conflict = new ConcurrencyConflictError('Version mismatch', { version: 2 });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.errorCode).toBe('CONCURRENCY_CONFLICT');

    const blocked = new TaskBlockedError('Task is blocked', [{ id: '1', title: 'Prereq' }]);
    expect(blocked.statusCode).toBe(422);
    expect(blocked.errorCode).toBe('TASK_BLOCKED');
  });
});
