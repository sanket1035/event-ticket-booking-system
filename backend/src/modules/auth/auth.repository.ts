import { Role, User } from '@prisma/client';
import { prisma } from '../../config/prisma';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export class AuthRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async createUser(data: CreateUserParams): Promise<User> {
    return prisma.user.create({ data });
  }
}

export const authRepository = new AuthRepository();
