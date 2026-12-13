import React from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  return (
    <div
      className={`flex min-h-screen flex-col ${
        isLanding ? 'bg-transparent text-white' : 'bg-[#FAF8F3] text-[#1C1C1E]'
      }`}
    >
      <Navbar />
      <main
        className={isLanding ? 'w-full flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6'}
      >
        {children}
      </main>
      <footer
        className={`border-t py-5 text-center text-xs ${
          isLanding
            ? 'border-white/10 bg-[#0B0D12]/70 text-white/60 backdrop-blur-md'
            : 'border-[#1C1C1E]/10 bg-[#FAF8F3] text-[#1C1C1E]/55'
        }`}
      >
        EventHub — Craftsperson Event Ticket Booking System
      </footer>
    </div>
  );
}
