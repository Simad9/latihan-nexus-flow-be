import { describe, expect, test } from 'bun:test';
import { sendSuccess, sendError } from '../../src/utils/response';

describe('Util: response.ts', () => {
  test('sendSuccess constructs standardized success payload', () => {
    let responseData: any;
    let statusCode: number = 0;
    const mockContext: any = {
      json: (data: any, code: number) => {
        responseData = data;
        statusCode = code;
        return { data, code };
      },
    };

    sendSuccess(mockContext, { id: 1 }, 'Success message', 200);
    expect(statusCode).toBe(200);
    expect(responseData.success).toBe(true);
    expect(responseData.message).toBe('Success message');
    expect(responseData.data.id).toBe(1);
  });

  test('sendError constructs standardized error payload', () => {
    let responseData: any;
    let statusCode: number = 0;
    const mockContext: any = {
      json: (data: any, code: number) => {
        responseData = data;
        statusCode = code;
        return { data, code };
      },
    };

    sendError(mockContext, 'Resource forbidden', 403, 'FORBIDDEN');
    expect(statusCode).toBe(403);
    expect(responseData.success).toBe(false);
    expect(responseData.error).toBe('FORBIDDEN');
    expect(responseData.message).toBe('Resource forbidden');
  });
});
