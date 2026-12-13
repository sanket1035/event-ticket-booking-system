import { User } from '../types';
import { apiRequest } from './api';

export interface WithdrawResponse {
  withdrawnAmount: string;
  walletBalance: string;
  message: string;
}

export async function fetchMyAccount(): Promise<User> {
  const data = await apiRequest<{ user: User }>('/account/me');
  return data.user;
}

export async function withdrawWalletRequest(amount: number): Promise<WithdrawResponse> {
  return apiRequest<WithdrawResponse>('/account/withdraw', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
}
