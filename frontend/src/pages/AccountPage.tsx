import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, CheckCircle2, Mail, Shield, User as UserIcon, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchMyAccount, withdrawWalletRequest } from '../services/accountService';
import { ApiError } from '../services/api';
import { User } from '../types';
import { formatCurrency } from '../utils/formatters';

export function AccountPage() {
  const [profile, setProfile] = useState<User | null>(null);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMyAccount()
      .then((user) => {
        if (!cancelled) {
          setProfile(user);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load account details');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const balance = Number(profile?.walletBalance ?? 0);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid withdrawal amount greater than zero.');
      return;
    }

    setError('');
    setSuccessMessage('');
    setWithdrawing(true);

    try {
      const res = await withdrawWalletRequest(numericAmount);
      setProfile((prev) => (prev ? { ...prev, walletBalance: res.walletBalance } : prev));
      setAmount('');
      setSuccessMessage(
        `Withdrew ${formatCurrency(res.withdrawnAmount)}. Remaining balance: ${formatCurrency(
          res.walletBalance,
        )}.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Withdrawal failed');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return <p className="py-12 text-center text-sm text-[#1C1C1E]/60">Loading your account...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase text-[#1C1C1E]">My Account</h1>
          <p className="mt-1 text-sm text-[#1C1C1E]/65">
            Manage your profile details and withdraw eligible ticket cancellation refunds.
          </p>
        </div>
        <Link
          to="/bookings"
          className="rounded-full border border-[#1C1C1E]/20 bg-white px-4 py-2 text-sm font-semibold text-[#1C1C1E] transition hover:bg-[#1C1C1E] hover:text-white"
        >
          View My Bookings
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Information */}
        <section className="rounded-3xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-lg font-bold uppercase text-[#1C1C1E]">
            Profile Details
          </h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F3] p-4">
              <UserIcon className="h-5 w-5 text-[#3B4BFF]" />
              <div>
                <dt className="text-xs text-[#1C1C1E]/60">Account Name</dt>
                <dd className="font-semibold text-[#1C1C1E]">{profile?.name}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F3] p-4">
              <Mail className="h-5 w-5 text-[#3B4BFF]" />
              <div>
                <dt className="text-xs text-[#1C1C1E]/60">Email / Login ID</dt>
                <dd className="font-semibold text-[#1C1C1E]">{profile?.email}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F3] p-4">
              <Shield className="h-5 w-5 text-[#3B4BFF]" />
              <div>
                <dt className="text-xs text-[#1C1C1E]/60">Role</dt>
                <dd className="font-semibold text-[#1C1C1E]">{profile?.role}</dd>
              </div>
            </div>
          </dl>
        </section>

        {/* Refund Wallet & Withdraw */}
        <section className="overflow-hidden rounded-3xl bg-[#1C1C1E] p-6 text-white shadow-md sm:p-8">
          <div className="flex items-start justify-between gap-4 pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D88CFF]">
                <Wallet className="h-4 w-4" />
                Refund Wallet
              </span>
              <p className="mt-1 text-xs text-white/65">
                Available money from cancelled bookings ready to withdraw
              </p>
            </div>
            <div className="text-right">
              <span className="block text-[10px] uppercase tracking-wider text-white/55">
                Available Balance
              </span>
              <span className="font-display text-3xl font-bold text-emerald-300">
                {formatCurrency(balance)}
              </span>
            </div>
          </div>

          <div className="ticket-divider pt-5">
            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="withdraw-amount"
                    className="block text-xs font-medium uppercase tracking-wider text-white/75"
                  >
                    Withdrawal Amount
                  </label>
                  {balance > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(balance))}
                      className="text-xs font-semibold text-[#D88CFF] hover:underline"
                    >
                      Withdraw Full Balance
                    </button>
                  )}
                </div>
                <input
                  id="withdraw-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={balance > 0 ? balance : undefined}
                  required
                  disabled={balance <= 0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={balance > 0 ? 'Enter amount to withdraw' : 'No funds available'}
                  className="mt-1.5 w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#D88CFF] focus:outline-none disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={withdrawing || balance <= 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3B4BFF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D88CFF] hover:text-[#1C1C1E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>{withdrawing ? 'Processing...' : 'Withdraw Money'}</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
