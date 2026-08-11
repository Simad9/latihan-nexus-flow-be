import { Context } from 'hono';
import { ContentfulStatusCode } from 'hono/utils/http-status';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  blockedBy?: any[];
  details?: any;
}

export function sendSuccess<T>(c: Context, data: T, message?: string, statusCode: ContentfulStatusCode = 200) {
  const body: ApiResponse<T> = {
    success: true,
    ...(message && { message }),
    data,
  };
  return c.json(body, statusCode);
}

export function sendError(
  c: Context,
  message: string,
  statusCode: ContentfulStatusCode = 400,
  errorCode: string = 'BAD_REQUEST',
  extra?: Record<string, any>
) {
  const body: Record<string, any> = {
    success: false,
    error: errorCode,
    message,
    ...extra,
  };
  return c.json(body, statusCode);
}
