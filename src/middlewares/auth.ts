import { Context, Next } from 'hono';
import { prisma } from '../config/db.js';
import { verifyToken } from '../utils/jwt.js';
import { UnauthorizedError } from '../utils/errors.js';
import { User } from '@prisma/client';

export type AuthUser = Omit<User, 'password'>;

declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
  }
}

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or invalid Authorization header');
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    throw new UnauthorizedError('Token not provided');
  }

  const payload = verifyToken(token);
  const userId = payload.sub || (payload as any).id;

  if (!userId) {
    throw new UnauthorizedError('Invalid token payload');
  }

  const user = await prisma.user.findFirst({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      role: true,
      department: true,
      createdAt: true,
      updatedAt: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt) {
    throw new UnauthorizedError('User account not found or deactivated');
  }

  c.set('user', user as AuthUser);
  await next();
}
