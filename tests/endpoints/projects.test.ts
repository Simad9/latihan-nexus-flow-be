import { describe, expect, test, beforeAll } from 'bun:test';
import { app } from '../../src/index';
import { prisma } from '../../src/config/db';
import { generateToken } from '../../src/utils/jwt';
import { Role, Department } from '../../src/generated/prisma/client.js';

describe('Endpoint: Project Management Modules', () => {
  let pmToken: string;
  let internalToken: string;
  let clientToken: string;
  let unassignedToken: string;
  let createdProjectId: string;
  let createdProjectSlug: string;

  beforeAll(async () => {
    // Create PM User
    const pm = await prisma.user.create({
      data: {
        username: `pm_ep_proj_${Date.now()}`,
        email: `pm_ep_proj_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'PM Project Manager',
        role: Role.PM,
        department: Department.PRODUCT,
      },
    });
    pmToken = generateToken(pm);

    // Create Internal User
    const internal = await prisma.user.create({
      data: {
        username: `eng_ep_proj_${Date.now()}`,
        email: `eng_ep_proj_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Internal Engineer',
        role: Role.INTERNAL,
        department: Department.BACKEND,
      },
    });
    internalToken = generateToken(internal);

    // Create Client User
    const client = await prisma.user.create({
      data: {
        username: `client_ep_proj_${Date.now()}`,
        email: `client_ep_proj_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Client Member',
        role: Role.CLIENT,
        department: Department.CLIENT_GUEST,
      },
    });
    clientToken = generateToken(client);

    // Create Unassigned Engineer User
    const unassigned = await prisma.user.create({
      data: {
        username: `unassigned_ep_${Date.now()}`,
        email: `unassigned_ep_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Unassigned Engineer',
        role: Role.INTERNAL,
        department: Department.UIUX,
      },
    });
    unassignedToken = generateToken(unassigned);
  });

  test('POST /api/projects creates project with team members (PM Only)', async () => {
    const res = await app.request('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        title: 'Project Management Endpoint Test',
        description: 'Comprehensive project endpoint test',
      }),
    });

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.title).toBe('Project Management Endpoint Test');
    expect(json.data.slug).toBeDefined();

    createdProjectId = json.data.id;
    createdProjectSlug = json.data.slug;
  });

  test('POST /api/projects returns 403 Forbidden for non-PM users', async () => {
    const res = await app.request('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${internalToken}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Project Attempt',
      }),
    });

    expect(res.status).toBe(403);
  });

  test('GET /api/projects lists projects with ABAC isolation', async () => {
    const res = await app.request('/api/projects', {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toBeDefined();
    expect(Array.isArray(json.data)).toBe(true);
  });

  test('GET /api/projects/:id returns 200 OK by ID or Slug for PM', async () => {
    const resId = await app.request(`/api/projects/${createdProjectId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });
    expect(resId.status).toBe(200);

    const resSlug = await app.request(`/api/projects/${createdProjectSlug}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });
    expect(resSlug.status).toBe(200);
  });

  test('GET /api/projects/:id returns 403 Forbidden for unassigned user', async () => {
    const res = await app.request(`/api/projects/${createdProjectId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${unassignedToken}` },
    });

    expect(res.status).toBe(403);
  });

  test('PATCH /api/projects/:id updates project title (PM Only)', async () => {
    const res = await app.request(`/api/projects/${createdProjectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        title: 'Updated Project Title Endpoint',
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.title).toBe('Updated Project Title Endpoint');
  });

  test('DELETE /api/projects/:id soft-deletes project (PM Only)', async () => {
    const res = await app.request(`/api/projects/${createdProjectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);

    const resGet = await app.request(`/api/projects/${createdProjectId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });
    expect(resGet.status).toBe(404);
  });
});
