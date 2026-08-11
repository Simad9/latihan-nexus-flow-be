import { describe, expect, test, beforeAll } from 'bun:test';
import { app } from '../../src/index';
import { prisma } from '../../src/config/db';
import { generateToken } from '../../src/utils/jwt';
import { Role, Department } from '../../src/generated/prisma/client.js';

describe('Endpoint: Auth Modules', () => {
  const timestamp = Date.now();
  const testUser = {
    username: `auth_ep_${timestamp}`,
    email: `auth_ep_${timestamp}@nodewave.id`,
    password: 'Password123!',
    name: 'Auth Endpoint User',
    role: Role.INTERNAL,
    department: Department.BACKEND,
  };

  test('POST /api/v1/auth/register creates a new user account', async () => {
    const res = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.username).toBe(testUser.username);
    expect(json.data.email).toBe(testUser.email);
  });

  test('POST /api/v1/auth/login authenticates user using username and returns JWT accessToken', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: testUser.username,
        password: testUser.password,
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.accessToken).toBeDefined();
    expect(json.data.user.username).toBe(testUser.username);
  });

  test('POST /api/v1/auth/login authenticates user using email and returns JWT accessToken', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password,
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.accessToken).toBeDefined();
    expect(json.data.user.email).toBe(testUser.email);
  });

  test('POST /api/v1/auth/login authenticates user using identifier and returns JWT accessToken', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: testUser.email,
        password: testUser.password,
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.accessToken).toBeDefined();
    expect(json.data.user.email).toBe(testUser.email);
  });

  test('POST /api/v1/auth/login returns 401 Unauthorized on invalid credentials', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: testUser.username,
        password: 'WrongPassword123!',
      }),
    });

    expect(res.status).toBe(401);
  });

  test('GET /api/v1/auth/me returns current user profile for valid token', async () => {
    const dbUser = await prisma.user.findUnique({ where: { email: testUser.email } });
    const token = generateToken(dbUser!);

    const res = await app.request('/api/v1/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.email).toBe(testUser.email);
  });
});
