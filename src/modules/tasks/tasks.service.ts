import { prisma } from '../../config/db.js';
import { AuthUser } from '../../middlewares/auth.js';
import { ABACPermission } from '../../middlewares/rbac.js';
import {
  NotFoundError,
  BadRequestError,
  ForbiddenError,
  TaskBlockedError,
  ConcurrencyConflictError,
} from '../../utils/errors.js';
import { CreateTaskInput, UpdateTaskInput } from './tasks.schema.js';
import { generateSlug } from '../../utils/slug.js';
import {
  EzFilterQueryParams,
  buildPrismaWhereClause,
  buildPaginatedEnvelope,
} from '../../utils/ezfilter.js';
import { Role, TaskStatus } from '@prisma/client';

export class TasksService {
  static async createTask(
    projectIdOrInput: string | (CreateTaskInput & { projectId?: string }),
    inputOrUserId: CreateTaskInput | string,
    pmUserIdArg?: string
  ) {
    let projectIdOrSlug: string;
    let input: CreateTaskInput & { projectId?: string };
    let pmUserId: string;

    if (typeof projectIdOrInput === 'string') {
      projectIdOrSlug = projectIdOrInput;
      input = inputOrUserId as CreateTaskInput;
      pmUserId = pmUserIdArg as string;
    } else {
      input = projectIdOrInput;
      pmUserId = inputOrUserId as string;
      projectIdOrSlug = input.projectId || '';
    }

    if (!projectIdOrSlug) {
      throw new BadRequestError('Project ID is required');
    }

    const project = await prisma.project.findFirst({
      where: {
        OR: [{ id: projectIdOrSlug }, { slug: projectIdOrSlug }],
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (input.assigneeId) {
      const assignee = await prisma.user.findFirst({
        where: { id: input.assigneeId, deletedAt: null },
      });
      if (!assignee) {
        throw new NotFoundError('Assignee user not found');
      }
    }

    let initialStatus: TaskStatus = TaskStatus.TODO;
    let validPrereqIds: string[] = [];

    if (input.prerequisiteTaskIds && input.prerequisiteTaskIds.length > 0) {
      const prereqTasks = await prisma.task.findMany({
        where: {
          id: { in: input.prerequisiteTaskIds },
          projectId: project.id,
          deletedAt: null,
        },
        select: { id: true, status: true },
      });

      if (prereqTasks.length !== input.prerequisiteTaskIds.length) {
        throw new BadRequestError('One or more prerequisite tasks do not exist in this project');
      }

      validPrereqIds = prereqTasks.map((t: { id: string; status: TaskStatus }) => t.id);
      const hasIncompletePrereqs = prereqTasks.some((t: { id: string; status: TaskStatus }) => t.status !== TaskStatus.DO);
      if (hasIncompletePrereqs) {
        initialStatus = TaskStatus.BLOCKED;
      }
    }

    const baseSlug = generateSlug(input.title) || 'task';

    const task = await prisma.$transaction(async (tx: any) => {
      let slug = baseSlug;
      let count = 1;
      while (await tx.task.findUnique({ where: { slug } })) {
        slug = `${baseSlug}-${count}`;
        count++;
      }

      const createdTask = await tx.task.create({
        data: {
          title: input.title,
          slug,
          description: input.description,
          department: input.department,
          status: initialStatus,
          isClientVisible: input.isClientVisible ?? false,
          version: 1,
          projectId: project.id,
          assigneeId: input.assigneeId || null,
          dependencies: {
            create: validPrereqIds.map((prerequisiteId) => ({ prerequisiteId })),
          },
        },
        include: {
          project: { select: { id: true, slug: true, title: true } },
          assignee: { select: { id: true, name: true, email: true, role: true, department: true } },
          dependencies: {
            include: {
              prerequisite: { select: { id: true, title: true, status: true } },
            },
          },
        },
      });

      await tx.taskAuditLog.create({
        data: {
          taskId: createdTask.id,
          projectId: project.id,
          userId: pmUserId,
          action: 'CREATE',
          changedColumn: 'task',
          oldValue: null,
          newValue: createdTask.title,
        },
      });

      return createdTask;
    });

    return task;
  }

  static async listTasksByProject(projectIdOrSlug: string, user: AuthUser) {
    const project = await prisma.project.findFirst({
      where: {
        OR: [{ id: projectIdOrSlug }, { slug: projectIdOrSlug }],
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const canAccess = await ABACPermission.canUserAccessProject(user, project.id);
    if (!canAccess) {
      throw new ForbiddenError('You do not have access to this project');
    }

    const isClient = user.role === Role.CLIENT;

    if (isClient) {
      const tasks = await prisma.task.findMany({
        where: {
          projectId: project.id,
          isClientVisible: true,
          deletedAt: null,
        },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          status: true,
          isClientVisible: true,
          version: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return tasks;
    }

    const tasks = await prisma.task.findMany({
      where: {
        projectId: project.id,
        deletedAt: null,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true, role: true, department: true },
        },
        dependencies: {
          include: {
            prerequisite: {
              select: { id: true, slug: true, title: true, status: true },
            },
          },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            action: true,
            changedColumn: true,
            oldValue: true,
            newValue: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedTasks = tasks.map((task: any) => {
      const incompletePrereqs = task.dependencies.filter(
        (dep: any) => dep.prerequisite.status !== TaskStatus.DO
      );
      const isBlocked = incompletePrereqs.length > 0;

      return {
        ...task,
        isBlocked,
      };
    });

    return formattedTasks;
  }

  static async listTasks(user: AuthUser, ezParams: EzFilterQueryParams) {
    const enforceWhere: Record<string, unknown> = { deletedAt: null };

    if (user.role === Role.INTERNAL) {
      enforceWhere.project = {
        internalMembers: {
          some: {
            userId: user.id,
          },
        },
      };
    } else if (user.role === Role.CLIENT) {
      enforceWhere.isClientVisible = true;
      const clientProjectId = await ABACPermission.getClientProjectId(user.id);
      enforceWhere.projectId = clientProjectId || 'no-access-project-id';
    }

    const where = buildPrismaWhereClause(ezParams, enforceWhere);
    const page = ezParams.page || 1;
    const rows = ezParams.rows || 10;
    const skip = (page - 1) * rows;
    const orderKey = ezParams.orderKey || 'createdAt';
    const orderRule = ezParams.orderRule || 'desc';

    const isClient = user.role === Role.CLIENT;

    const [tasks, totalRows] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take: rows,
        orderBy: { [orderKey]: orderRule },
        include: isClient
          ? undefined
          : {
              project: { select: { id: true, slug: true, title: true } },
              assignee: { select: { id: true, name: true, email: true, role: true, department: true } },
              dependencies: {
                include: {
                  prerequisite: { select: { id: true, title: true, status: true } },
                },
              },
            },
      }),
      prisma.task.count({ where }),
    ]);

    let formattedData: unknown[] = tasks;
    if (isClient) {
      formattedData = tasks.map((t: any) => ({
        id: t.id,
        slug: t.slug,
        title: t.title,
        status: t.status,
      }));
    }

    return buildPaginatedEnvelope(formattedData, page, rows, totalRows);
  }

  static async updateTask(taskIdOrSlug: string, input: UpdateTaskInput, user: AuthUser) {
    if (user.role === Role.CLIENT) {
      throw new ForbiddenError('Client users are not allowed to update tasks');
    }

    const dbTask = await prisma.task.findFirst({
      where: {
        OR: [{ id: taskIdOrSlug }, { slug: taskIdOrSlug }],
        deletedAt: null,
      },
      include: {
        dependencies: {
          include: {
            prerequisite: { select: { id: true, title: true, status: true, deletedAt: true } },
          },
        },
      },
    });

    if (!dbTask) {
      throw new NotFoundError('Task not found');
    }

    // ABAC restrictions for INTERNAL role
    if (user.role === Role.INTERNAL) {
      if (user.department !== dbTask.department) {
        throw new ForbiddenError('You are only allowed to update tasks matching your department');
      }

      if (
        (input.title !== undefined && input.title !== dbTask.title) ||
        (input.description !== undefined && input.description !== dbTask.description) ||
        (input.department !== undefined && input.department !== dbTask.department) ||
        (input.isClientVisible !== undefined && input.isClientVisible !== dbTask.isClientVisible) ||
        (input.prerequisiteTaskIds !== undefined)
      ) {
        throw new ForbiddenError('Internal team members can only update task status and attachmentUrl');
      }
    }

    // Optimistic Concurrency Control
    if (input.version !== dbTask.version) {
      throw new ConcurrencyConflictError(
        'Data conflict: Task has been modified by another user. Please refresh.',
        { currentVersion: dbTask.version, providedVersion: input.version }
      );
    }

    // Dependency Enforcement when status changes to IN_PROGRESS or DO
    const targetStatus = input.status;
    if (targetStatus && (targetStatus === TaskStatus.IN_PROGRESS || targetStatus === TaskStatus.DO)) {
      const incompletePrereqs = dbTask.dependencies.filter(
        (dep: any) => !dep.prerequisite.deletedAt && dep.prerequisite.status !== TaskStatus.DO
      );

      if (incompletePrereqs.length > 0) {
        const blockedBy = incompletePrereqs.map((p: any) => ({
          id: p.prerequisite.id,
          title: p.prerequisite.title,
          status: p.prerequisite.status,
        }));
        throw new TaskBlockedError(
          'Cannot update task: Prerequisite task(s) are not yet DONE.',
          blockedBy
        );
      }
    }

    // Sync prerequisiteTaskIds if PM sent it
    if (user.role === Role.PM && input.prerequisiteTaskIds !== undefined) {
      let validPrereqIds: string[] = [];
      if (input.prerequisiteTaskIds.length > 0) {
        const prereqs = await prisma.task.findMany({
          where: {
            id: { in: input.prerequisiteTaskIds },
            projectId: dbTask.projectId,
            deletedAt: null,
          },
          select: { id: true },
        });
        validPrereqIds = prereqs.map((p: { id: string }) => p.id);
      }

      await prisma.taskDependency.deleteMany({
        where: { taskId: dbTask.id },
      });

      if (validPrereqIds.length > 0) {
        await prisma.taskDependency.createMany({
          data: validPrereqIds.map((prerequisiteId: string) => ({
            taskId: dbTask.id,
            prerequisiteId,
          })),
        });
      }
    }

    const updatedTask = await prisma.$transaction(async (tx: any) => {
      const newVersion = dbTask.version + 1;
      const updateData: Record<string, unknown> = {
        version: newVersion,
      };

      const auditLogsToCreate: Array<{
        taskId: string;
        projectId: string;
        userId: string;
        action: string;
        changedColumn: string;
        oldValue: string | null;
        newValue: string | null;
      }> = [];

      if (input.title !== undefined && input.title !== dbTask.title) {
        updateData.title = input.title;
        const baseSlug = generateSlug(input.title) || 'task';
        if (baseSlug !== dbTask.slug) {
          let newSlug = baseSlug;
          let count = 1;
          while (true) {
            const existing = await tx.task.findUnique({ where: { slug: newSlug } });
            if (existing && existing.id !== dbTask.id) {
              newSlug = `${baseSlug}-${count}`;
              count++;
            } else {
              break;
            }
          }
          updateData.slug = newSlug;
        }
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'title',
          oldValue: dbTask.title,
          newValue: input.title,
        });
      }

      if (input.description !== undefined && input.description !== dbTask.description) {
        updateData.description = input.description;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'description',
          oldValue: dbTask.description || null,
          newValue: input.description || null,
        });
      }

      if (input.department !== undefined && input.department !== dbTask.department) {
        updateData.department = input.department;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'department',
          oldValue: dbTask.department,
          newValue: input.department,
        });
      }

      if (input.status !== undefined && input.status !== dbTask.status) {
        updateData.status = input.status;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_STATUS',
          changedColumn: 'status',
          oldValue: dbTask.status,
          newValue: input.status,
        });
      }

      if (input.isClientVisible !== undefined && input.isClientVisible !== dbTask.isClientVisible) {
        updateData.isClientVisible = input.isClientVisible;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'isClientVisible',
          oldValue: String(dbTask.isClientVisible),
          newValue: String(input.isClientVisible),
        });
      }

      if (input.assigneeId !== undefined && input.assigneeId !== dbTask.assigneeId) {
        updateData.assigneeId = input.assigneeId;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'assigneeId',
          oldValue: dbTask.assigneeId || null,
          newValue: input.assigneeId || null,
        });
      }

      if (input.attachmentUrl !== undefined && input.attachmentUrl !== dbTask.attachmentUrl) {
        updateData.attachmentUrl = input.attachmentUrl;
        auditLogsToCreate.push({
          taskId: dbTask.id,
          projectId: dbTask.projectId,
          userId: user.id,
          action: 'UPDATE_INFO',
          changedColumn: 'attachmentUrl',
          oldValue: dbTask.attachmentUrl || null,
          newValue: input.attachmentUrl || null,
        });
      }

      const res = await tx.task.update({
        where: { id: dbTask.id },
        data: updateData,
        include: {
          project: { select: { id: true, slug: true, title: true } },
          assignee: { select: { id: true, name: true, email: true, role: true, department: true } },
          dependencies: {
            include: {
              prerequisite: { select: { id: true, slug: true, title: true, status: true } },
            },
          },
        },
      });

      if (auditLogsToCreate.length > 0) {
        await tx.taskAuditLog.createMany({
          data: auditLogsToCreate,
        });
      }

      return res;
    });

    return updatedTask;
  }

  static async deleteTask(taskIdOrSlug: string, pmUserId: string) {
    const task = await prisma.task.findFirst({
      where: {
        OR: [{ id: taskIdOrSlug }, { slug: taskIdOrSlug }],
        deletedAt: null,
      },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    await prisma.$transaction(async (tx: any) => {
      const now = new Date();

      await tx.task.update({
        where: { id: task.id },
        data: { deletedAt: now },
      });

      await tx.taskAuditLog.create({
        data: {
          taskId: task.id,
          projectId: task.projectId,
          userId: pmUserId,
          action: 'DELETE',
          changedColumn: 'deletedAt',
          oldValue: null,
          newValue: now.toISOString(),
        },
      });
    });

    return { message: 'Task soft-deleted successfully' };
  }



  static async addDependency(taskId: string, prerequisiteId: string) {
    if (taskId === prerequisiteId) {
      throw new BadRequestError('A task cannot depend on itself');
    }

    const [task, prerequisite] = await Promise.all([
      prisma.task.findFirst({ where: { id: taskId, deletedAt: null } }),
      prisma.task.findFirst({ where: { id: prerequisiteId, deletedAt: null } }),
    ]);

    if (!task) {
      throw new NotFoundError('Target task not found');
    }
    if (!prerequisite) {
      throw new NotFoundError('Prerequisite task not found');
    }

    if (task.projectId !== prerequisite.projectId) {
      throw new BadRequestError('Prerequisite task must belong to the same project');
    }

    const existingLink = await prisma.taskDependency.findUnique({
      where: {
        taskId_prerequisiteId: { taskId, prerequisiteId },
      },
    });
    if (existingLink) {
      return existingLink;
    }

    const isCyclic = await TasksService.hasDependencyPath(prerequisiteId, taskId);
    if (isCyclic) {
      throw new BadRequestError('Cyclic dependency detected: linking these tasks would create a loop');
    }

    const dependency = await prisma.taskDependency.create({
      data: {
        taskId,
        prerequisiteId,
      },
      include: {
        task: { select: { id: true, title: true } },
        prerequisite: { select: { id: true, title: true, status: true } },
      },
    });

    return dependency;
  }

  static async removeDependency(taskId: string, dependencyId: string) {
    const dependency = await prisma.taskDependency.findFirst({
      where: {
        id: dependencyId,
        taskId,
      },
    });

    if (!dependency) {
      throw new NotFoundError('Task dependency link not found');
    }

    await prisma.taskDependency.delete({
      where: { id: dependencyId },
    });

    return { message: 'Dependency link removed successfully' };
  }

  private static async hasDependencyPath(startTaskId: string, targetTaskId: string): Promise<boolean> {
    const visited = new Set<string>();
    const queue: string[] = [startTaskId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === targetTaskId) {
        return true;
      }

      if (visited.has(current)) continue;
      visited.add(current);

      const dependencies = await prisma.taskDependency.findMany({
        where: { taskId: current },
        select: { prerequisiteId: true },
      });

      for (const dep of dependencies) {
        if (!visited.has(dep.prerequisiteId)) {
          queue.push(dep.prerequisiteId);
        }
      }
    }

    return false;
  }
}
