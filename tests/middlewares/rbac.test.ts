import { describe, expect, test } from 'bun:test';
import { requirePM, requireInternalOrPM } from '../../src/middlewares/rbac';
import { Role } from '../../src/generated/prisma/client.js';

describe('Middleware: rbac.ts', () => {
  test('requirePM permits PM user and throws ForbiddenError for non-PM', async () => {
    let nextCalled = false;
    const pmContext: any = {
      get: (key: string) => (key === 'user' ? { role: Role.PM } : undefined),
    };
    await requirePM(pmContext, async () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(true);

    const engContext: any = {
      get: (key: string) => (key === 'user' ? { role: Role.INTERNAL } : undefined),
    };
    expect(requirePM(engContext, async () => {})).rejects.toThrow('Operation forbidden for role: INTERNAL');
  });

  test('requireInternalOrPM permits INTERNAL and PM users, rejects CLIENT', async () => {
    let nextCalled = false;
    const internalContext: any = {
      get: (key: string) => (key === 'user' ? { role: Role.INTERNAL } : undefined),
    };
    await requireInternalOrPM(internalContext, async () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(true);

    const clientContext: any = {
      get: (key: string) => (key === 'user' ? { role: Role.CLIENT } : undefined),
    };
    expect(requireInternalOrPM(clientContext, async () => {})).rejects.toThrow('Operation forbidden for role: CLIENT');
  });
});
