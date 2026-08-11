import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from './errors.js';
import { Department, Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  username: string;
  email: string;
  role: Role;
  department: Department;
}

export function generateToken(
  user: { id: string; username: string; email: string; role: Role; department: Department },
  expiresIn: string = '7d'
): string {
  const payload: JwtPayload = {
    sub: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    department: user.department,
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    return decoded;
  } catch (error) {
    throw new UnauthorizedError('Invalid or expired token');
  }
}
