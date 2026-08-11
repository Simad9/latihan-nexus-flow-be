import { TaskStatus } from '@prisma/client';
import { prisma } from '../../config/db.js';

/**
 * Checks if a task is blocked by incomplete prerequisite tasks (status != DO).
 */
export async function checkTaskBlockedStatus(taskId: string): Promise<{
  isBlocked: boolean;
  incompletePrerequisiteIds: string[];
}> {
  const dependencies = await prisma.taskDependency.findMany({
    where: { taskId },
    include: {
      prerequisite: {
        select: {
          id: true,
          status: true,
          deletedAt: true,
        },
      },
    },
  });

  const incompletePrerequisites = dependencies.filter(
    (dep: any) => !dep.prerequisite.deletedAt && dep.prerequisite.status !== TaskStatus.DO
  );

  return {
    isBlocked: incompletePrerequisites.length > 0,
    incompletePrerequisiteIds: incompletePrerequisites.map((dep: any) => dep.prerequisite.id),
  };
}

/**
 * Creates an entry in TaskAuditLog.
 */
export async function createAuditLog(params: {
  taskId: string;
  projectId: string;
  userId: string;
  action: string;
  changedColumn?: string;
  oldValue?: string | null;
  newValue?: string | null;
}) {
  return await prisma.taskAuditLog.create({
    data: {
      taskId: params.taskId,
      projectId: params.projectId,
      userId: params.userId,
      action: params.action,
      changedColumn: params.changedColumn,
      oldValue: params.oldValue !== undefined && params.oldValue !== null ? String(params.oldValue) : null,
      newValue: params.newValue !== undefined && params.newValue !== null ? String(params.newValue) : null,
    },
  });
}
