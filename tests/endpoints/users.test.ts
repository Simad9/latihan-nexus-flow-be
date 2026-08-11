import { describe, expect, test, beforeAll } from 'bun:test';
import { app } from '../../src/index';
import { prisma } from '../../src/config/db';
import { generateToken } from '../../src/utils/jwt';
import { Role, Department } from '../../src/generated/prisma/client.js';

describe('Endpoint: User Management Modules', () => {
  let pmToken: string;
  let engineerToken: string;

  beforeAll(async () => {
    // PM User
    const pm = await prisma.user.create({
      data: {
        username: `pm_ep_usr_${Date.now()}`,
        email: `pm_ep_usr_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'PM User Manager',
        role: Role.PM,
        department: Department.PRODUCT,
      },
    });
    pmToken = generateToken(pm);

    // Engineer User
    const engineer = await prisma.user.create({
      data: {
        username: `eng_ep_usr_${Date.now()}`,
        email: `eng_ep_usr_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Engineer Endpoint User',
        role: Role.INTERNAL,
        department: Department.BACKEND,
      },
    });
    engineerToken = generateToken(engineer);

    // Client User
    await prisma.user.create({
      data: {
        username: `client_ep_usr_${Date.now()}`,
        email: `client_ep_usr_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Client Endpoint User',
        role: Role.CLIENT,
        department: Department.CLIENT_GUEST,
      },
    });
  });

  test('GET /api/users returns 200 OK for PM with id, username, name, role, department', async () => {
    const res = await app.request('/api/users', {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    const user = json.data[0];
    expect(user.id).toBeDefined();
    expect(user.username).toBeDefined();
    expect(user.name).toBeDefined();
    expect(user.role).toBeDefined();
    expect(user.department).toBeDefined();
  });

  test('GET /api/users/internal returns only INTERNAL users for PM', async () => {
    const res = await app.request('/api/users/internal', {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.data)).toBe(true);
    for (const u of json.data) {
      expect(u.role).toBe('INTERNAL');
    }
  });

  test('GET /api/users/client returns only CLIENT users for PM', async () => {
    const res = await app.request('/api/users/client', {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.data)).toBe(true);
    for (const u of json.data) {
      expect(u.role).toBe('CLIENT');
    }
  });

  test('GET /api/users returns 403 Forbidden for non-PM users', async () => {
    const res = await app.request('/api/users', {
      method: 'GET',
      headers: { Authorization: `Bearer ${engineerToken}` },
    });

    expect(res.status).toBe(403);
  });
});
