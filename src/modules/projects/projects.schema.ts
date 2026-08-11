import { z } from 'zod';

export const createProjectSchema = z.object({
  title: z.string().min(2, 'Project title must be at least 2 characters'),
  description: z.string().optional(),
  internalMemberIds: z.array(z.string().uuid('Invalid internal user UUID')).optional().default([]),
  clientMemberIds: z.array(z.string().uuid('Invalid client user UUID')).optional().default([]),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  title: z.string().min(2, 'Project title must be at least 2 characters').optional(),
  description: z.string().optional(),
  internalMemberIds: z.array(z.string().uuid('Invalid internal user UUID')).optional(),
  clientMemberIds: z.array(z.string().uuid('Invalid client user UUID')).optional(),
});

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
