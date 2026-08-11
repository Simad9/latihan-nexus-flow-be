import { prisma } from '../../config/db.js';
import { hashPassword, comparePassword } from '../../utils/password.js';
import { generateToken } from '../../utils/jwt.js';
import { BadRequestError, UnauthorizedError } from '../../utils/errors.js';
import { RegisterInput, LoginInput } from './auth.schema.js';

export class AuthService {
  // Register a new user
  static async register(input: RegisterInput) {
    const existingUser = await prisma.user.findFirst({
      where: { email: input.email, username: input.username },
    });

    if (existingUser) {
      throw new BadRequestError('Email or username is already registered');
    }

    const hashedPassword = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        username: input.username,
        password: hashedPassword,
        name: input.name,
        role: input.role,
        department: input.department,
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true, // PM | INTERNAL | CLIENT
        department: true, // PRODUCT | UIUX | FRONTEND | BACKEND | CLIENT_GUEST
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  static async login(input: LoginInput) {
    const loginIdentifier = (input.identifier || input.email || input.username)?.trim();

    if (!loginIdentifier) {
      throw new BadRequestError('Username, email, or identifier is required');
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: loginIdentifier },
          { username: loginIdentifier },
        ],
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isPasswordValid = await comparePassword(input.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const accessToken = generateToken({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      department: user.department,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }
}
