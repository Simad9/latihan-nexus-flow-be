import { Hono } from 'hono';
import { UsersService } from './users.service.js';
import { sendSuccess } from '../../utils/response.js';
import { authMiddleware } from '../../middlewares/auth.js';
import { requirePM } from '../../middlewares/rbac.js';
import { Department, Role } from '@prisma/client';


const userRoutes = new Hono();

// Apply auth & requirePM middleware to all user management endpoints
userRoutes.use('*', authMiddleware, requirePM);

/**
 * GET /api/users/internal
 * Get all internal users (role == INTERNAL)
 */
userRoutes.get('/internal', async (c) => {
  const users = await UsersService.getInternalUsers();
  return sendSuccess(c, users, 'Internal users retrieved successfully', 200);
});

/**
 * GET /api/users/client
 * Get all client users (role == CLIENT)
 */
userRoutes.get('/client', async (c) => {
  const users = await UsersService.getClientUsers();
  return sendSuccess(c, users, 'Client users retrieved successfully', 200);
});

/**
 * GET /api/users
 * Get all users with optional ?role= & ?department= query parameters
 */
userRoutes.get('/', async (c) => {
  const roleParam = c.req.query('role');
  const deptParam = c.req.query('department');

  const role = roleParam && Object.values(Role).includes(roleParam as Role)
    ? (roleParam as Role)
    : undefined;

  const department = deptParam && Object.values(Department).includes(deptParam as Department)
    ? (deptParam as Department)
    : undefined;

  const users = await UsersService.getAllUsers({ role, department });
  return sendSuccess(c, users, 'Users retrieved successfully', 200);
});

export { userRoutes };
