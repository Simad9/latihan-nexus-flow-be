import { ContentfulStatusCode } from 'hono/utils/http-status';

export class AppError extends Error {
  public statusCode: ContentfulStatusCode;
  public errorCode: string;
  public details?: any;

  constructor(message: string, statusCode: ContentfulStatusCode = 400, errorCode: string = 'BAD_REQUEST', details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request', details?: any) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized access') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConcurrencyConflictError extends AppError {
  constructor(
    message: string = 'Task data has been modified by another user. Please refresh and try again.',
    details?: any
  ) {
    super(message, 409, 'CONCURRENCY_CONFLICT', details);
  }
}

export class TaskBlockedError extends AppError {
  constructor(message: string = 'Cannot start task. Prerequisite tasks are incomplete.', blockedBy?: any[]) {
    super(message, 422, 'TASK_BLOCKED', blockedBy);
  }
}
