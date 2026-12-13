import { Role, User } from '@prisma/client';
import { prisma } from '../../src/config/prisma';
import { signToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

export async function createTestUser(
  overrides: Partial<{ name: string; email: string; password: string; role: Role }> = {},
): Promise<{ user: User; token: string }> {
  const email = (overrides.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const passwordHash = await hashPassword(overrides.password ?? 'Password123!');
  const role = overrides.role ?? Role.USER;

  const user = await prisma.user.create({
    data: {
      name: overrides.name ?? 'Test User',
      email,
      passwordHash,
      role,
    },
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { user, token };
}
