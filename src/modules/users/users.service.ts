import { Department, Role } from '@prisma/client';
import { prisma } from '../../config/db.js';

export const userSelect = {
  id: true,
  username: true,
  email: true,
  name: true,
  role: true,
  department: true,
};

export class UsersService {
  /**
   * Get all active users, optionally filtered by role or department
   */
  static async getAllUsers(filter?: { role?: Role; department?: Department }) {
    const where: any = {};
    if (filter?.role) {
      where.role = filter.role;
    }
    if (filter?.department) {
      where.department = filter.department;
    }

    const users = await prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { name: 'asc' },
    });

    return users;
  }

  /**
   * Get internal users (role == INTERNAL)
   */
  static async getInternalUsers() {
    const users = await prisma.user.findMany({
      where: { role: Role.INTERNAL },
      select: userSelect,
      orderBy: { name: 'asc' },
    });

    return users;
  }

  /**
   * Get client users (role == CLIENT)
   */
  static async getClientUsers() {
    const users = await prisma.user.findMany({
      where: { role: Role.CLIENT },
      select: userSelect,
      orderBy: { name: 'asc' },
    });

    return users;
  }
}
