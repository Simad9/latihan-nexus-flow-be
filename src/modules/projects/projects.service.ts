import { prisma } from "../../config/db.js";
import { AuthUser } from "../../middlewares/auth.js";
import { ABACPermission } from "../../middlewares/rbac.js";
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
} from "../../utils/errors.js";
import { CreateProjectInput, UpdateProjectInput } from "./projects.schema.js";
import { generateSlug } from "../../utils/slug.js";
import {
  calculateProgressPercentage,
  calculateTotalMembers,
} from "./projects.utils.js";
import {
  EzFilterQueryParams,
  buildPrismaWhereClause,
  buildPaginatedEnvelope,
} from "../../utils/ezfilter.js";
import { Role, TaskStatus } from "@prisma/client";

export class ProjectsService {
  static async createProject(input: CreateProjectInput, pmUserId: string) {
    const baseSlug = generateSlug(input.title) || 'project';
    let slug = baseSlug;
    let count = 1;
    while (await prisma.project.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    // Validate internal users if provided
    let validInternalIds: string[] = [];
    if (input.internalMemberIds && input.internalMemberIds.length > 0) {
      const internalUsers = await prisma.user.findMany({
        where: {
          id: { in: input.internalMemberIds },
          role: Role.INTERNAL,
          deletedAt: null,
        },
        select: { id: true },
      });
      validInternalIds = internalUsers.map((u: { id: string }) => u.id);
    }

    // Validate client users if provided
    let validClientIds: string[] = [];
    if (input.clientMemberIds && input.clientMemberIds.length > 0) {
      const clientUsers = await prisma.user.findMany({
        where: {
          id: { in: input.clientMemberIds },
          role: Role.CLIENT,
          deletedAt: null,
        },
        select: { id: true },
      });
      validClientIds = clientUsers.map((u: { id: string }) => u.id);
    }

    const project = await prisma.project.create({
      data: {
        title: input.title,
        slug,
        description: input.description,
        createdById: pmUserId,
        internalMembers: {
          create: validInternalIds.map((userId) => ({ userId })),
        },
        clientMembers: {
          create: validClientIds.map((userId) => ({ userId })),
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            department: true,
          },
        },
        internalMembers: {
          select: {
            id: true,
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                department: true,
              },
            },
          },
        },
        clientMembers: {
          select: {
            id: true,
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                department: true,
              },
            },
          },
        },
      },
    });

    const totalMembers = calculateTotalMembers(
      project.internalMembers.length,
      project.clientMembers.length,
      true,
    );

    return {
      ...project,
      totalMembers,
      progressPercentage: 0,
    };
  }

  static async listProjects(user: AuthUser, ezParams: EzFilterQueryParams) {
    const enforceWhere: Record<string, any> = { deletedAt: null };

    if (user.role === Role.INTERNAL) {
      enforceWhere.internalMembers = {
        some: {
          userId: user.id,
        },
      };
    } else if (user.role === Role.CLIENT) {
      enforceWhere.clientMembers = {
        some: {
          userId: user.id,
        },
      };
    }

    const where = buildPrismaWhereClause(ezParams, enforceWhere);
    const page = ezParams.page || 1;
    const rows = ezParams.rows || 10;
    const skip = (page - 1) * rows;
    const orderKey = ezParams.orderKey || "createdAt";
    const orderRule = ezParams.orderRule || "desc";

    const [projects, totalRows] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: rows,
        orderBy: { [orderKey]: orderRule },
        include: {
          internalMembers: {
            select: { id: true, userId: true },
          },
          clientMembers: {
            select: { id: true, userId: true },
          },
          tasks: {
            where: { deletedAt: null },
            select: { id: true, status: true },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    const formattedProjects = projects.map((p: any) => {
      const totalMembers = calculateTotalMembers(
        p.internalMembers.length,
        p.clientMembers.length,
        true,
      );
      const progressPercentage = calculateProgressPercentage(p.tasks);

      const { internalMembers, clientMembers, tasks, ...rest } = p;
      return {
        ...rest,
        totalMembers,
        progressPercentage,
      };
    });

    return buildPaginatedEnvelope(formattedProjects, page, rows, totalRows);
  }

  static async getProjectById(idOrSlug: string, user: AuthUser) {
    const project = await prisma.project.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        deletedAt: null,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            department: true,
          },
        },
        internalMembers: {
          select: {
            id: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                department: true,
              },
            },
          },
        },
        clientMembers: {
          select: {
            id: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        tasks: {
          where: { deletedAt: null },
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundError("Project not found");
    }

    // Access check: PM can access any project; non-PM must be internalMember or clientMember
    const canAccess =
      user.role === Role.PM ||
      project.internalMembers.some((m: any) => m.userId === user.id) ||
      project.clientMembers.some((m: any) => m.userId === user.id);

    if (!canAccess) {
      throw new ForbiddenError("User does not belong to this project");
    }

    const progressPercentage = calculateProgressPercentage(project.tasks);
    const { tasks, ...projectDetails } = project;

    return {
      ...projectDetails,
      progressPercentage,
    };
  }

  static async updateProject(idOrSlug: string, input: UpdateProjectInput) {
    const existingProject = await prisma.project.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        deletedAt: null,
      },
    });

    if (!existingProject) {
      throw new NotFoundError("Project not found");
    }

    const updateData: Record<string, any> = {};

    if (input.title !== undefined) {
      updateData.title = input.title;
      const baseSlug = generateSlug(input.title) || 'project';
      if (baseSlug !== existingProject.slug) {
        let newSlug = baseSlug;
        let count = 1;
        while (true) {
          const existing = await prisma.project.findUnique({ where: { slug: newSlug } });
          if (existing && existing.id !== existingProject.id) {
            newSlug = `${baseSlug}-${count}`;
            count++;
          } else {
            break;
          }
        }
        updateData.slug = newSlug;
      }
    }

    if (input.description !== undefined) {
      updateData.description = input.description;
    }

    // Sync internal members if provided
    if (input.internalMemberIds !== undefined) {
      let validInternalIds: string[] = [];
      if (input.internalMemberIds.length > 0) {
        const internalUsers = await prisma.user.findMany({
          where: {
            id: { in: input.internalMemberIds },
            role: Role.INTERNAL,
            deletedAt: null,
          },
          select: { id: true },
        });
        validInternalIds = internalUsers.map((u: { id: string }) => u.id);
      }

      await prisma.internalMember.deleteMany({
        where: { projectId: existingProject.id },
      });

      if (validInternalIds.length > 0) {
        await prisma.internalMember.createMany({
          data: validInternalIds.map((userId) => ({
            projectId: existingProject.id,
            userId,
          })),
        });
      }
    }

    // Sync client members if provided
    if (input.clientMemberIds !== undefined) {
      let validClientIds: string[] = [];
      if (input.clientMemberIds.length > 0) {
        const clientUsers = await prisma.user.findMany({
          where: {
            id: { in: input.clientMemberIds },
            role: Role.CLIENT,
            deletedAt: null,
          },
          select: { id: true },
        });
        validClientIds = clientUsers.map((u: { id: string }) => u.id);
      }

      await prisma.clientMember.deleteMany({
        where: { projectId: existingProject.id },
      });

      if (validClientIds.length > 0) {
        await prisma.clientMember.createMany({
          data: validClientIds.map((userId) => ({
            projectId: existingProject.id,
            userId,
          })),
        });
      }
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.project.update({
        where: { id: existingProject.id },
        data: updateData,
      });
    }

    const updatedProject = await prisma.project.findUnique({
      where: { id: existingProject.id },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            department: true,
          },
        },
        internalMembers: {
          select: {
            id: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                department: true,
              },
            },
          },
        },
        clientMembers: {
          select: {
            id: true,
            userId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        tasks: {
          where: { deletedAt: null },
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!updatedProject) {
      throw new NotFoundError("Project not found");
    }

    const totalMembers = calculateTotalMembers(
      updatedProject.internalMembers.length,
      updatedProject.clientMembers.length,
      true,
    );
    const progressPercentage = calculateProgressPercentage(
      updatedProject.tasks,
    );

    const { tasks, ...projectDetails } = updatedProject;

    return {
      ...projectDetails,
      totalMembers,
      progressPercentage,
    };
  }

  static async deleteProject(idOrSlug: string) {
    const existingProject = await prisma.project.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        deletedAt: null,
      },
    });

    if (!existingProject) {
      throw new NotFoundError("Project not found");
    }

    await prisma.project.update({
      where: { id: existingProject.id },
      data: { deletedAt: new Date() },
    });

    return { message: "Project soft-deleted successfully" };
  }

  static async getDailySummary(projectIdOrSlug: string, user: AuthUser) {
    if (user.role === Role.CLIENT) {
      throw new ForbiddenError('Client users are not allowed to view standup summary');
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

    const canAccess = await ABACPermission.canUserAccessProject(user, project.id);
    if (!canAccess) {
      throw new ForbiddenError('You do not have access to this project');
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const completedAuditLogs = await prisma.taskAuditLog.findMany({
      where: {
        projectId: project.id,
        action: 'UPDATE_STATUS',
        newValue: TaskStatus.DO,
        createdAt: { gte: twentyFourHoursAgo },
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            department: true,
            assignee: { select: { department: true } },
          },
        },
        user: { select: { department: true } },
      },
    });

    const completedMap = new Map<
      string,
      { taskId: string; title: string; department: string }
    >();
    for (const log of completedAuditLogs) {
      if (!completedMap.has(log.taskId)) {
        completedMap.set(log.taskId, {
          taskId: log.task.id,
          title: log.task.title,
          department: log.task.assignee?.department || log.task.department || log.user.department,
        });
      }
    }

    const projectTasks = await prisma.task.findMany({
      where: {
        projectId: project.id,
        deletedAt: null,
        status: {
          in: [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED],
        },
      },
      include: {
        assignee: { select: { department: true } },
        dependencies: {
          include: {
            prerequisite: { select: { id: true, title: true, status: true } },
          },
        },
      },
    });

    const blockedToday: Array<{
      taskId: string;
      title: string;
      department: string;
      blockedBy: string[];
    }> = [];

    for (const task of projectTasks) {
      const incompletePrereqs = task.dependencies.filter(
        (p: any) => p.prerequisite.status !== TaskStatus.DO
      );
      if (incompletePrereqs.length > 0) {
        blockedToday.push({
          taskId: task.id,
          title: task.title,
          department: task.assignee?.department || task.department || 'BACKEND',
          blockedBy: incompletePrereqs.map((p: any) => p.prerequisite.id),
        });
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];

    return {
      projectId: project.id,
      slug: project.slug,
      date: todayStr,
      completedYesterday: Array.from(completedMap.values()),
      blockedToday,
    };
  }

  static async getAuditLogs(
    projectIdOrSlug: string,
    user: AuthUser,
    ezParams?: EzFilterQueryParams
  ) {
    if (user.role !== Role.PM) {
      throw new ForbiddenError('Only Project Managers are allowed to view audit logs');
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

    const ez = ezParams || {};
    const page = ez.page || 1;
    const rows = ez.rows || 10;
    const skip = (page - 1) * rows;
    const orderKey = ez.orderKey || 'createdAt';
    const orderRule = ez.orderRule || 'desc';

    const where = buildPrismaWhereClause(ez, { projectId: project.id });

    const [auditLogs, totalRows] = await Promise.all([
      prisma.taskAuditLog.findMany({
        where,
        skip,
        take: rows,
        orderBy: { [orderKey]: orderRule },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              department: true,
            },
          },
          task: {
            select: {
              id: true,
              slug: true,
              title: true,
            },
          },
        },
      }),
      prisma.taskAuditLog.count({ where }),
    ]);

    return buildPaginatedEnvelope(auditLogs, page, rows, totalRows);
  }
}
