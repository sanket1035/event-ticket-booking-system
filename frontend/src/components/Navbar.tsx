import { ArrowUpRight, Calendar, LogIn, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#1C1C1E]/10 bg-[#FAF8F3]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-[#1C1C1E]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1C1C1E] text-white">
            <Ticket className="h-4 w-4 text-[#D88CFF]" />
          </span>
          <span className="font-display tracking-tight">EventHub</span>
        </Link>

        <nav className="flex items-center gap-3 text-sm font-medium text-[#1C1C1E]/80 sm:gap-5">
          <Link to="/" className="flex items-center gap-1.5 transition hover:text-[#3B4BFF]">
            <Calendar className="h-4 w-4" />
            <span>Events</span>
          </Link>

          {isAuthenticated && (
            <Link to="/bookings" className="transition hover:text-[#3B4BFF]">
              My Bookings
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-full border border-[#3B4BFF]/25 bg-[#3B4BFF]/10 px-3 py-1 text-xs font-semibold text-[#3B4BFF] transition hover:bg-[#3B4BFF]/15"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-3 border-l border-[#1C1C1E]/15 pl-3 sm:pl-4">
              <span className="hidden items-center gap-1.5 text-xs font-medium text-[#1C1C1E]/70 sm:flex">
                <UserIcon className="h-3.5 w-3.5" />
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1C1C1E]/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1C1E] transition hover:bg-[#1C1C1E] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 border-l border-[#1C1C1E]/15 pl-3 sm:pl-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1C1C1E] bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1C1C1E] transition hover:bg-[#1C1C1E] hover:text-white"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 rounded-full bg-[#3B4BFF] px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#1C1C1E]"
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
