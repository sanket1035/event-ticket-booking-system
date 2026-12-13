import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';

export class AccountService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        walletBalance: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User account not found');
    }

    return user;
  }

  async withdraw(userId: string, amount: number) {
    const withdrawDecimal = new Prisma.Decimal(amount).toDecimalPlaces(2);

    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId} FOR UPDATE`;

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, walletBalance: true },
      });

      if (!user) {
        throw new NotFoundError('User account not found');
      }

      if (new Prisma.Decimal(user.walletBalance).lt(withdrawDecimal)) {
        throw new ConflictError('Insufficient wallet balance for withdrawal');
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: { walletBalance: { decrement: withdrawDecimal } },
        select: { walletBalance: true },
      });

      return {
        withdrawnAmount: withdrawDecimal.toString(),
        walletBalance: updated.walletBalance.toString(),
        message: 'Withdrawal processed successfully',
      };
    });
  }
}

export const accountService = new AccountService();
