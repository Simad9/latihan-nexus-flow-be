import { describe, expect, test, beforeAll } from 'bun:test';
import { app } from '../../src/index';
import { prisma } from '../../src/config/db';
import { generateToken } from '../../src/utils/jwt';
import { Role, Department, TaskStatus } from '../../src/generated/prisma';

describe('Endpoint: Immutable Audit Trail & Daily Standup Summary', () => {
  let pmToken: string;
  let engineerToken: string;
  let clientToken: string;

  let testProjectId: string;
  let testTaskId: string;

  beforeAll(async () => {
    // PM User
    const pm = await prisma.user.create({
      data: {
        username: `pm_ep_audit_${Date.now()}`,
        email: `pm_ep_audit_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'PM Audit Manager',
        role: Role.PM,
        department: Department.PRODUCT,
      },
    });
    pmToken = generateToken(pm);

    // Engineer User
    const engineer = await prisma.user.create({
      data: {
        username: `eng_ep_audit_${Date.now()}`,
        email: `eng_ep_audit_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Engineer Audit Test',
        role: Role.INTERNAL,
        department: Department.BACKEND,
      },
    });
    engineerToken = generateToken(engineer);

    // Client User
    const client = await prisma.user.create({
      data: {
        username: `client_ep_audit_${Date.now()}`,
        email: `client_ep_audit_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Client Audit Guest',
        role: Role.CLIENT,
        department: Department.CLIENT_GUEST,
      },
    });
    clientToken = generateToken(client);

    // Create Project
    const project = await prisma.project.create({
      data: {
        title: 'Audit & Standup Endpoint Test Project',
        slug: `audit-standup-project-ep-${Date.now()}`,
        description: 'Audit log history and 24-hour standup summary test suite',
        createdById: pm.id,
        internalMembers: { create: [{ userId: engineer.id }] },
        clientMembers: { create: [{ userId: client.id }] },
      },
    });
    testProjectId = project.id;

    // Create Task (creates CREATE audit log)
    const task = await prisma.task.create({
      data: {
        title: 'Audit Test Task Endpoint',
        slug: `audit-task-ep-${Date.now()}`,
        department: Department.BACKEND,
        status: TaskStatus.TODO,
        version: 1,
        projectId: testProjectId,
        assigneeId: engineer.id,
      },
    });
    testTaskId = task.id;

    // Create Audit Log entry
    await prisma.taskAuditLog.create({
      data: {
        taskId: testTaskId,
        projectId: testProjectId,
        userId: engineer.id,
        action: 'CREATE',
        changedColumn: 'status',
        oldValue: null,
        newValue: 'TODO',
      },
    });
  });

  test('GET /api/projects/:projectId/audit-logs returns 200 OK with paginated ezfilter envelope for PM', async () => {
    const res = await app.request(`/api/projects/${testProjectId}/audit-logs?page=1&rows=5`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.data).toBeDefined();
    expect(Array.isArray(json.data.data)).toBe(true);
    expect(json.data.data.length).toBeGreaterThan(0);
    expect(json.data.meta).toBeDefined();
    expect(json.data.meta.page).toBe(1);
    expect(json.data.meta.rows).toBe(5);
    expect(json.data.meta.totalRows).toBeGreaterThan(0);

    const log = json.data.data[0];
    expect(log.id).toBeDefined();
    expect(log.action).toBeDefined();
    expect(log.user).toBeDefined();
    expect(log.user.name).toBeDefined();
    expect(log.user.username).toBeDefined();
    expect(log.user.department).toBeDefined();
  });

  test('GET /api/projects/:projectId/audit-logs returns 403 Forbidden for non-PM users', async () => {
    const resEng = await app.request(`/api/projects/${testProjectId}/audit-logs`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${engineerToken}` },
    });
    expect(resEng.status).toBe(403);

    const resClient = await app.request(`/api/projects/${testProjectId}/audit-logs`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    expect(resClient.status).toBe(403);
  });

  test('GET /api/projects/:projectId/standup-summary returns 200 OK for PM & INTERNAL with structured summary', async () => {
    const res = await app.request(`/api/projects/${testProjectId}/standup-summary`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${engineerToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.completedYesterday).toBeDefined();
    expect(json.data.blockedToday).toBeDefined();
  });

  test('GET /api/projects/:projectId/standup-summary returns 403 Forbidden for CLIENT users', async () => {
    const res = await app.request(`/api/projects/${testProjectId}/standup-summary`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${clientToken}` },
    });

    expect(res.status).toBe(403);
  });
});
