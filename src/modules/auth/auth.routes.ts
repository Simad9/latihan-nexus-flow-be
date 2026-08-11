import { Hono } from 'hono';
import { AuthService } from './auth.service.js';
import { registerSchema, loginSchema } from './auth.schema.js';
import { sendSuccess } from '../../utils/response.js';
import { authMiddleware } from '../../middlewares/auth.js';

const authRoutes = new Hono();

authRoutes.post('/register', async (c) => {
  const body = await c.req.json();
  const input = registerSchema.parse(body);

  const user = await AuthService.register(input);
  return sendSuccess(c, user, 'User registered successfully', 201);
});

authRoutes.post('/login', async (c) => {
  const body = await c.req.json();
  const input = loginSchema.parse(body);

  const result = await AuthService.login(input);
  return sendSuccess(c, result, 'Login successful', 200);
});

authRoutes.post('/logout', (c) => {
  // Stateless session invalidation response
  return sendSuccess(c, { message: 'Logged out successfully' }, 'Logged out successfully', 200);
});

authRoutes.get('/me', authMiddleware, (c) => {
  const user = c.get('user');
  return sendSuccess(c, user, 'User profile retrieved successfully', 200);
});

export { authRoutes };
