import { Department, TaskStatus } from '@prisma/client';
import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters'),
  description: z.string().optional(),
  department: z.nativeEnum(Department, { required_error: 'Department is required' }),
  assigneeId: z.string().uuid('Invalid assignee user ID').optional().nullable(),
  isClientVisible: z.boolean().optional().default(false),
  prerequisiteTaskIds: z.array(z.string().uuid('Invalid prerequisite task UUID')).optional().default([]),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  version: z.number({ required_error: 'Version is required for concurrency control' }),
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  department: z.nativeEnum(Department).optional(),
  assigneeId: z.string().uuid('Invalid assignee user ID').optional().nullable(),
  isClientVisible: z.boolean().optional(),
  prerequisiteTaskIds: z.array(z.string().uuid('Invalid prerequisite task UUID')).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  attachmentUrl: z.string().optional().nullable(),
});

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const addDependencySchema = z.object({
  prerequisiteId: z.string().uuid('Invalid prerequisite task ID'),
});

export type AddDependencyInput = z.infer<typeof addDependencySchema>;
