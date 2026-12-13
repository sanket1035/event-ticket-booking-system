import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { UnauthorizedError } from '../../utils/errors';
import { accountService } from './account.service';
import { WithdrawInput } from './account.validation';

export const getAccount = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const user = await accountService.getProfile(req.user.userId);
  res.status(200).json({ user });
});

export const withdrawFunds = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { amount } = req.body as WithdrawInput;
  const result = await accountService.withdraw(req.user.userId, amount);
  res.status(200).json(result);
});
