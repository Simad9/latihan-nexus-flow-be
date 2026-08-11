import { describe, expect, test, beforeAll } from 'bun:test';
import { authMiddleware } from '../../src/middlewares/auth';
import { generateToken } from '../../src/utils/jwt';
import { prisma } from '../../src/config/db';
import { Role, Department } from '../../src/generated/prisma/client.js';

describe('Middleware: auth.ts', () => {
  let testUser: any;

  beforeAll(async () => {
    testUser = await prisma.user.create({
      data: {
        username: `mw_auth_${Date.now()}`,
        email: `mw_auth_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'MW Auth User',
        role: Role.PM,
        department: Department.PRODUCT,
      },
    });
  });

  test('authMiddleware throws UnauthorizedError if Authorization header is missing', async () => {
    const mockContext: any = {
      req: {
        header: () => undefined,
      },
    };

    expect(authMiddleware(mockContext, async () => {})).rejects.toThrow('Missing or invalid Authorization header');
  });

  test('authMiddleware verifies JWT token and sets user in Hono context', async () => {
    const token = generateToken(testUser);

    let contextUser: any;
    const mockContext: any = {
      req: {
        header: (name: string) => (name === 'Authorization' ? `Bearer ${token}` : undefined),
      },
      set: (key: string, val: any) => {
        if (key === 'user') contextUser = val;
      },
    };

    let nextCalled = false;
    await authMiddleware(mockContext, async () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(contextUser).toBeDefined();
    expect(contextUser.id).toBe(testUser.id);
    expect(contextUser.role).toBe('PM');
  });
});
