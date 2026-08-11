import { Hono } from 'hono';
import { ProjectsService } from './projects.service.js';
import { createProjectSchema, updateProjectSchema } from './projects.schema.js';
import { TasksService } from '../tasks/tasks.service.js';
import { createTaskSchema } from '../tasks/tasks.schema.js';
import { sendSuccess } from '../../utils/response.js';
import { authMiddleware } from '../../middlewares/auth.js';
import { requirePM } from '../../middlewares/rbac.js';
import { parseEzFilterQuery } from '../../utils/ezfilter.js';
import { BadRequestError } from '../../utils/errors.js';

const projectRoutes = new Hono();

projectRoutes.post('/', authMiddleware, requirePM, async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const input = createProjectSchema.parse(body);

  const project = await ProjectsService.createProject(input, user.id);
  return sendSuccess(c, project, 'Project created successfully', 201);
});

projectRoutes.get('/', authMiddleware, async (c) => {
  const user = c.get('user');
  const ezParams = parseEzFilterQuery(c);

  const result = await ProjectsService.listProjects(user, ezParams);
  return c.json(result, 200);
});

projectRoutes.get('/:id/daily-summary', authMiddleware, async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  if (!id) {
    throw new BadRequestError('Project ID is required');
  }

  const result = await ProjectsService.getDailySummary(id, user);
  return sendSuccess(c, result, 'Daily standup summary retrieved successfully', 200);
});

projectRoutes.get('/:id', authMiddleware, async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  if (!id) {
    throw new BadRequestError('Project ID is required');
  }

  const result = await ProjectsService.getProjectById(id, user);
  return sendSuccess(c, result, 'Project details retrieved successfully', 200);
});

projectRoutes.patch('/:id', authMiddleware, requirePM, async (c) => {
  const id = c.req.param('id');
  if (!id) {
    throw new BadRequestError('Project ID is required');
  }
  const body = await c.req.json();
  const input = updateProjectSchema.parse(body);

  const result = await ProjectsService.updateProject(id, input);
  return sendSuccess(c, result, 'Project updated successfully', 200);
});

projectRoutes.delete('/:id', authMiddleware, requirePM, async (c) => {
  const id = c.req.param('id');
  if (!id) {
    throw new BadRequestError('Project ID is required');
  }

  const result = await ProjectsService.deleteProject(id);
  return sendSuccess(c, result, 'Project soft-deleted successfully', 200);
});

projectRoutes.post('/:projectId/tasks', authMiddleware, requirePM, async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('projectId');
  if (!projectId) {
    throw new BadRequestError('Project ID is required');
  }

  const body = await c.req.json();
  const input = createTaskSchema.parse(body);

  const task = await TasksService.createTask(projectId, input, user.id);
  return sendSuccess(c, task, 'Task created successfully', 201);
});

projectRoutes.get('/:projectId/tasks', authMiddleware, async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('projectId');
  if (!projectId) {
    throw new BadRequestError('Project ID is required');
  }

  const result = await TasksService.listTasksByProject(projectId, user);
  return sendSuccess(c, result, 'Project tasks retrieved successfully', 200);
});

projectRoutes.get('/:projectId/audit-logs', authMiddleware, requirePM, async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('projectId');
  if (!projectId) {
    throw new BadRequestError('Project ID is required');
  }

  const ezParams = parseEzFilterQuery(c);
  const result = await ProjectsService.getAuditLogs(projectId, user, ezParams);
  return sendSuccess(c, result, 'Audit logs retrieved successfully', 200);
});

projectRoutes.get('/:projectId/standup-summary', authMiddleware, async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('projectId');
  if (!projectId) {
    throw new BadRequestError('Project ID is required');
  }

  const result = await ProjectsService.getDailySummary(projectId, user);
  return sendSuccess(c, result, 'Standup summary retrieved successfully', 200);
});

export { projectRoutes };
