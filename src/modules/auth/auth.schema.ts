import { Department, Role } from '@prisma/client';
import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.nativeEnum(Role),
  department: z.nativeEnum(Department),
});

export const loginSchema = z
  .object({
    username: z.string().optional(),
    email: z.string().optional(),
    identifier: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine(
    (data) =>
      Boolean(
        (data.username && data.username.trim().length > 0) ||
          (data.email && data.email.trim().length > 0) ||
          (data.identifier && data.identifier.trim().length > 0)
      ),
    {
      message: 'Username, email, or identifier is required',
      path: ['username'],
    }
  );

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
