import {
  ArrowUpRight,
  Calendar,
  LogIn,
  LogOut,
  ShieldCheck,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        isLanding
          ? 'border-white/15 bg-[#0B0D12]/65 text-white'
          : 'border-[#1C1C1E]/10 bg-[#FAF8F3]/95 text-[#1C1C1E]'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className={`flex items-center gap-2.5 text-lg font-bold ${
            isLanding ? 'text-white' : 'text-[#1C1C1E]'
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isLanding ? 'bg-white/15 text-[#D88CFF]' : 'bg-[#1C1C1E] text-[#D88CFF]'
            }`}
          >
            <Ticket className="h-4 w-4" />
          </span>
          <span className="font-display tracking-tight">EventHub</span>
        </Link>

        <nav
          className={`flex items-center gap-3 text-sm font-medium sm:gap-5 ${
            isLanding ? 'text-white/85' : 'text-[#1C1C1E]/80'
          }`}
        >
          <Link
            to="/events"
            className={`flex items-center gap-1.5 transition ${
              isLanding ? 'hover:text-[#D88CFF]' : 'hover:text-[#3B4BFF]'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Events</span>
          </Link>

          {isAuthenticated && (
            <Link
              to="/bookings"
              className={`transition ${
                isLanding ? 'hover:text-[#D88CFF]' : 'hover:text-[#3B4BFF]'
              }`}
            >
              My Bookings
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                isLanding
                  ? 'border-[#D88CFF]/40 bg-[#D88CFF]/15 text-[#D88CFF] hover:bg-[#D88CFF]/25'
                  : 'border-[#3B4BFF]/25 bg-[#3B4BFF]/10 text-[#3B4BFF] hover:bg-[#3B4BFF]/15'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          )}

          {isAuthenticated ? (
            <div
              className={`flex items-center gap-2.5 border-l pl-3 sm:pl-4 ${
                isLanding ? 'border-white/20' : 'border-[#1C1C1E]/15'
              }`}
            >
              <Link
                to="/account"
                title="My Account & Refund Wallet"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isLanding
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-[#1C1C1E]/5 text-[#1C1C1E] hover:bg-[#3B4BFF]/10 hover:text-[#3B4BFF]'
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isLanding
                    ? 'border-white/25 bg-black/30 text-white hover:bg-white hover:text-[#1C1C1E]'
                    : 'border-[#1C1C1E]/20 bg-white text-[#1C1C1E] hover:bg-[#1C1C1E] hover:text-white'
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <div
              className={`flex items-center gap-2.5 border-l pl-3 sm:pl-4 ${
                isLanding ? 'border-white/20' : 'border-[#1C1C1E]/15'
              }`}
            >
              <Link
                to="/login"
                className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                  isLanding
                    ? 'border-white/60 bg-black/30 text-white hover:bg-white hover:text-[#1C1C1E]'
                    : 'border-[#1C1C1E] bg-white text-[#1C1C1E] hover:bg-[#1C1C1E] hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 rounded-full bg-[#3B4BFF] px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#D88CFF] hover:text-[#1C1C1E]"
              >
                <span>Register</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
