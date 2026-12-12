import { Suspense } from "react";
import Navbar from "./navbar";
import NavbarSkeleton from "./navbar-skeleton";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 dark:bg-[#070b18]">
      <Suspense fallback={<NavbarSkeleton />}>
        <Navbar />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
        QCUMPS · QCU Multi-Purpose System · Offline local SQLite edition
      </footer>
    </div>
  );
}
