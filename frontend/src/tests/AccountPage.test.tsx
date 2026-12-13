import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountPage } from '../pages/AccountPage';
import * as accountService from '../services/accountService';

vi.mock('../services/accountService');

describe('AccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(accountService.fetchMyAccount).mockResolvedValue({
      id: 'u1',
      name: 'Demo User (demo123)',
      email: 'demo123@eventhub.local',
      role: 'USER',
      walletBalance: '800.00',
    });
    vi.mocked(accountService.withdrawWalletRequest).mockResolvedValue({
      withdrawnAmount: '300.00',
      walletBalance: '500.00',
      message: 'Withdrawal processed successfully',
    });
  });

  it('displays wallet balance and processes a withdrawal', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Demo User (demo123)')).toBeInTheDocument();
    expect(screen.getByText(/₹800/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/withdrawal amount/i), '300');
    await user.click(screen.getByRole('button', { name: /withdraw money/i }));

    await waitFor(() => {
      expect(accountService.withdrawWalletRequest).toHaveBeenCalledWith(300);
    });
    expect(await screen.findByText(/Withdrew ₹300/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹500/).length).toBeGreaterThanOrEqual(1);
  });
});
