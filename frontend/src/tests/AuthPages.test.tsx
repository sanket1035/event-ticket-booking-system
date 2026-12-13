import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ApiError } from '../services/api';
import * as authService from '../services/authService';

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof authService>();
  return {
    ...actual,
    loginRequest: vi.fn(),
    registerRequest: vi.fn(),
  };
});

describe('Auth Pages & Route Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('displays API error when login fails and navigates when login succeeds', async () => {
    vi.mocked(authService.loginRequest)
      .mockRejectedValueOnce(new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password'))
      .mockResolvedValueOnce({
        user: { id: 'u1', name: 'Sanket', email: 'sanket@test.com', role: 'USER' },
        token: 'jwt-token',
      });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/events" element={<div>Events Home</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/email or username/i), 'sanket@test.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'correctpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Events Home')).toBeInTheDocument();
  });

  it('fills demo123 and pass@123 when clicking Use Demo button', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /use demo/i }));
    expect(screen.getByLabelText(/email or username/i)).toHaveValue('demo123');
    expect(screen.getByLabelText(/password/i)).toHaveValue('pass@123');
  });

  it('registers a new user and redirects to home', async () => {
    vi.mocked(authService.registerRequest).mockResolvedValue({
      user: { id: 'u2', name: 'New User', email: 'new@test.com', role: 'USER' },
      token: 'jwt-token',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<div>Events Home</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'New User');
    await user.type(screen.getByLabelText(/email/i), 'new@test.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.registerRequest).toHaveBeenCalledWith(
        'New User',
        'new@test.com',
        'StrongPass123!',
      );
    });
    expect(await screen.findByText('Events Home')).toBeInTheDocument();
  });

  it('blocks non-admin USER from accessing admin-only ProtectedRoute', () => {
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'u1', name: 'Normal User', email: 'u@test.com', role: 'USER' }),
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<div>Home Fallback</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <div>Secret Admin Panel</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Home Fallback')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument();
  });
});
