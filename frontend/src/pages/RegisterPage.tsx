import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[#1C1C1E]/15 bg-white p-8 shadow-sm">
      <h1 className="font-display text-2xl font-bold uppercase text-[#1C1C1E]">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-[#1C1C1E]/65">
        Discover upcoming events and manage your ticket passes effortlessly.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-xs font-semibold text-[#1C1C1E]/80">
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Sanket Chaudhari"
            className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3.5 py-2.5 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold text-[#1C1C1E]/80"
          >
            Email
          </label>
          <input
            id="register-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3.5 py-2.5 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold text-[#1C1C1E]/80"
          >
            Password
          </label>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3.5 py-2.5 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1C1E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3B4BFF] disabled:opacity-60"
        >
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-[#1C1C1E]/65">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#3B4BFF] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
