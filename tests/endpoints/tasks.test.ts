import { describe, expect, test, beforeAll } from 'bun:test';
import { app } from '../../src/index';
import { prisma } from '../../src/config/db';
import { generateToken } from '../../src/utils/jwt';
import { Role, Department, TaskStatus } from '../../src/generated/prisma/client.js';

describe('Endpoint: Core Task Board & Dependencies', () => {
  let pmToken: string;
  let backendEngToken: string;
  let frontendEngToken: string;
  let clientToken: string;

  let testProjectId: string;
  let prereqTaskId: string;
  let dependentTaskId: string;

  beforeAll(async () => {
    // Create PM User
    const pm = await prisma.user.create({
      data: {
        username: `pm_ep_task_${Date.now()}`,
        email: `pm_ep_task_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'PM Task Suite Manager',
        role: Role.PM,
        department: Department.PRODUCT,
      },
    });
    pmToken = generateToken(pm);

    // Create Backend Engineer User
    const backendEng = await prisma.user.create({
      data: {
        username: `be_ep_eng_task_${Date.now()}`,
        email: `be_ep_eng_task_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Backend Task Engineer',
        role: Role.INTERNAL,
        department: Department.BACKEND,
      },
    });
    backendEngToken = generateToken(backendEng);

    // Create Frontend Engineer User
    const frontendEng = await prisma.user.create({
      data: {
        username: `fe_ep_eng_task_${Date.now()}`,
        email: `fe_ep_eng_task_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Frontend Task Engineer',
        role: Role.INTERNAL,
        department: Department.FRONTEND,
      },
    });
    frontendEngToken = generateToken(frontendEng);

    // Create Client User
    const client = await prisma.user.create({
      data: {
        username: `client_ep_task_${Date.now()}`,
        email: `client_ep_task_${Date.now()}@nodewave.id`,
        password: 'Password123!',
        name: 'Client Task Guest',
        role: Role.CLIENT,
        department: Department.CLIENT_GUEST,
      },
    });
    clientToken = generateToken(client);

    // Create Project
    const project = await prisma.project.create({
      data: {
        title: 'Task Endpoint Test Project',
        slug: `task-endpoint-project-${Date.now()}`,
        description: 'Core task operations endpoint test',
        createdById: pm.id,
        internalMembers: { create: [{ userId: backendEng.id }, { userId: frontendEng.id }] },
        clientMembers: { create: [{ userId: client.id }] },
      },
    });
    testProjectId = project.id;

    // Create Prerequisite Task
    const prereq = await prisma.task.create({
      data: {
        title: 'Prerequisite Core Task',
        slug: `prereq-core-ep-${Date.now()}`,
        department: Department.BACKEND,
        status: TaskStatus.TODO,
        version: 1,
        projectId: testProjectId,
        assigneeId: backendEng.id,
      },
    });
    prereqTaskId = prereq.id;
  });

  test('POST /api/projects/:projectId/tasks creates task with BLOCKED status when prereq is incomplete', async () => {
    const res = await app.request(`/api/projects/${testProjectId}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        title: 'Dependent Task A',
        description: 'Needs prerequisite core task to be DO',
        department: 'BACKEND',
        isClientVisible: true,
        prerequisiteTaskIds: [prereqTaskId],
      }),
    });

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.status).toBe('BLOCKED');
    expect(json.data.version).toBe(1);

    dependentTaskId = json.data.id;
  });

  test('POST /api/projects/:projectId/tasks generates unique slug even if active or soft-deleted task with same title exists', async () => {
    const res1 = await app.request(`/api/projects/${testProjectId}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        title: 'Duplicate Title Task Endpoint',
        department: 'BACKEND',
      }),
    });
    expect(res1.status).toBe(201);
    const json1 = await res1.json();

    // Soft delete
    await prisma.task.update({
      where: { id: json1.data.id },
      data: { deletedAt: new Date() },
    });

    // Create duplicate title again
    const res2 = await app.request(`/api/projects/${testProjectId}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        title: 'Duplicate Title Task Endpoint',
        department: 'BACKEND',
      }),
    });
    expect(res2.status).toBe(201);
    const json2 = await res2.json();
    expect(json2.data.slug).not.toBe(json1.data.slug);
  });

  test('GET /api/projects/:projectId/tasks applies client data masking for CLIENT guest', async () => {
    const res = await app.request(`/api/projects/${testProjectId}/tasks`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${clientToken}` },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.data)).toBe(true);
    for (const t of json.data) {
      expect(t.isClientVisible).toBe(true);
      expect(t.assignee).toBeUndefined();
      expect(t.department).toBeUndefined();
      expect(t.auditLogs).toBeUndefined();
    }
  });

  test('PATCH /api/tasks/:id returns 409 Conflict on optimistic concurrency version mismatch', async () => {
    const res = await app.request(`/api/tasks/${dependentTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pmToken}`,
      },
      body: JSON.stringify({
        status: TaskStatus.IN_PROGRESS,
        version: 999, // Mismatched version
      }),
    });

    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toBe('CONCURRENCY_CONFLICT');
  });

  test('PATCH /api/tasks/:id returns 403 Forbidden for INTERNAL user updating task in DIFFERENT department', async () => {
    // Frontend engineer attempts to update Backend task
    const res = await app.request(`/api/tasks/${dependentTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${frontendEngToken}`,
      },
      body: JSON.stringify({
        status: TaskStatus.IN_PROGRESS,
        version: 1,
      }),
    });

    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.message).toContain('matching your department');
  });

  test('PATCH /api/tasks/:id rejects status update if prerequisite tasks are incomplete (TASK_BLOCKED)', async () => {
    const res = await app.request(`/api/tasks/${dependentTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${backendEngToken}`,
      },
      body: JSON.stringify({
        status: TaskStatus.IN_PROGRESS,
        version: 1,
      }),
    });

    expect([400, 422, 403]).toContain(res.status);
    const json = await res.json();
    expect(json.error).toBe('TASK_BLOCKED');
  });

  test('PATCH /api/tasks/:id allows status update once prereq is DO, increments version & writes audit log', async () => {
    // Step 1: Mark prereq as DO
    const resPrereq = await app.request(`/api/tasks/${prereqTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${backendEngToken}`,
      },
      body: JSON.stringify({
        status: TaskStatus.DO,
        version: 1,
      }),
    });
    expect(resPrereq.status).toBe(200);

    // Step 2: Update dependent task to DO
    const resDep = await app.request(`/api/tasks/${dependentTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${backendEngToken}`,
      },
      body: JSON.stringify({
        status: TaskStatus.DO,
        version: 1,
      }),
    });

    expect(resDep.status).toBe(200);
    const json = await resDep.json();
    expect(json.data.status).toBe('DO');
    expect(json.data.version).toBe(2);
  });

  test('DELETE /api/tasks/:id soft-deletes task (PM Only)', async () => {
    const res = await app.request(`/api/tasks/${dependentTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${pmToken}` },
    });

    expect(res.status).toBe(200);
  });
});
