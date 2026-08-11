import { Context, Next } from 'hono';
import { AuthUser } from './auth.js';
import { ForbiddenError } from '../utils/errors.js';
import { prisma } from '../config/db.js';
import { Role } from '@prisma/client';

export function requireRole(...allowedRoles: Role[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user') as AuthUser;
    if (!user) {
      throw new ForbiddenError('User context missing');
    }

    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenError(`Operation forbidden for role: ${user.role}`);
    }

    await next();
  };
}

export const requirePM = requireRole(Role.PM);
export const requireInternalOrPM = requireRole(Role.PM, Role.INTERNAL);

export const ABACPermission = {
  canCreateProjectOrTask(user: AuthUser): boolean {
    return user.role === Role.PM;
  },

  canEditDescription(user: AuthUser): boolean {
    return user.role === Role.PM;
  },

  canManageDependencies(user: AuthUser): boolean {
    return user.role === Role.PM;
  },

  canUpdateStatusToInProgress(user: AuthUser): boolean {
    return user.role === Role.PM || user.role === Role.INTERNAL;
  },

  canUpdateStatusToDo(user: AuthUser, assigneeId: string | null): boolean {
    if (user.role === Role.PM) {
      return false; // Forbidden (Executors only according to PRD Matrix)
    }
    if (user.role === Role.INTERNAL) {
      return assigneeId === user.id; // Assigned Executor Only
    }
    return false;
  },

  canUpdateStatusToDone(user: AuthUser, assigneeId: string | null): boolean {
    return ABACPermission.canUpdateStatusToDo(user, assigneeId);
  },

  canUploadAttachment(user: AuthUser, assigneeId: string | null): boolean {
    if (user.role === Role.PM) {
      return true;
    }
    if (user.role === Role.INTERNAL) {
      return assigneeId === user.id;
    }
    return false;
  },

  async isProjectMember(userId: string, projectId: string): Promise<boolean> {
    const internalMember = await prisma.internalMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });
    if (internalMember) return true;

    const clientMember = await prisma.clientMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });
    return !!clientMember;
  },

  async getClientProjectId(userId: string): Promise<string | null> {
    const member = await prisma.clientMember.findFirst({
      where: { userId },
      select: { projectId: true },
    });
    return member?.projectId ?? null;
  },

  async canUserAccessProject(user: AuthUser, projectId: string): Promise<boolean> {
    if (user.role === Role.PM) {
      return true;
    }
    return ABACPermission.isProjectMember(user.id, projectId);
  },
};
