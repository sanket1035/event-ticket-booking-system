import React from 'react';
import { Navbar } from '../components/Navbar';

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F3] text-[#1C1C1E]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-[#1C1C1E]/10 bg-[#FAF8F3] py-5 text-center text-xs text-[#1C1C1E]/55">
        EventHub — Craftsperson Event Ticket Booking System
      </footer>
    </div>
  );
}
