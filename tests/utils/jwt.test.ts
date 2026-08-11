import { describe, expect, test } from 'bun:test';
import { generateToken, verifyToken } from '../../src/utils/jwt';
import { Role, Department } from '../../src/generated/prisma/client.js';

describe('Util: jwt.ts', () => {
  test('generateToken encodes payload into JWT and verifyToken decodes it', () => {
    const userPayload = {
      id: 'test-uuid-1234',
      username: 'jwt_test_user',
      email: 'jwt@nodewave.id',
      role: Role.PM,
      department: Department.PRODUCT,
    };

    const token = generateToken(userPayload);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');

    const decoded = verifyToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded.sub).toBe(userPayload.id);
    expect(decoded.username).toBe(userPayload.username);
    expect(decoded.role).toBe('PM');
  });

  test('verifyToken throws UnauthorizedError for invalid token string', () => {
    expect(() => verifyToken('invalid.jwt.token')).toThrow('Invalid or expired token');
  });
});
