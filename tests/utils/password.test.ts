import { describe, expect, test } from 'bun:test';
import { hashPassword, comparePassword } from '../../src/utils/password';

describe('Util: password.ts', () => {
  test('hashPassword hashes raw password and comparePassword validates it', async () => {
    const rawPassword = 'SecurePassword123!';
    const hashed = await hashPassword(rawPassword);

    expect(hashed).not.toBe(rawPassword);
    expect(hashed.length).toBeGreaterThan(10);

    const isValid = await comparePassword(rawPassword, hashed);
    expect(isValid).toBe(true);

    const isInvalid = await comparePassword('WrongPassword!', hashed);
    expect(isInvalid).toBe(false);
  });
});
