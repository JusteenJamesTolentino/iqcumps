import type { Metadata } from "next";
import Image from "next/image";
import AuthForm from "./auth-form";
import { ROLE_META } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to QCUMPS with your username and role.",
};

const CAPABILITIES = [
  {
    title: "Role-based access",
    body: "Developer, admin, department, staff, and student access enforced on the server.",
  },
  {
    title: "Offline by design",
    body: "Accounts and sessions live in a local SQLite file on this device.",
  },
  {
    title: "Attendance for students",
    body: "Student accounts land directly in the attendance system.",
  },
];

export default function Auth() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0b1020] px-12 py-8 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-qc-grid opacity-60" />
        <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[24rem] rounded-full bg-violet-600/25 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <Image
              src="/qcu-logo.png"
              alt="Quezon City University logo"
              width={44}
              height={44}
              loading="eager"
              className="size-11 rounded-full object-contain shadow-lg shadow-indigo-900/50"
            />
            <div>
              <p className="text-lg font-semibold tracking-tight">QCUMPS</p>
              <p className="text-[11px] tracking-[0.18em] text-indigo-200/80 uppercase">
                QCU Multi-Purpose System
              </p>
            </div>
          </div>

          <h2 className="mt-8 max-w-md text-[2.25rem] leading-[1.08] font-semibold tracking-tight">
            One local system for
            <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
              {" "}
              schedules, data, and attendance.
            </span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-300/90">
            Secure sign-in with roles that decide exactly what each account can
            see and do without an internet connection.
          </p>

          <ul className="mt-6 space-y-3">
            {CAPABILITIES.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
                  <svg viewBox="0 0 24 24" fill="none" className="size-3.5" aria-hidden="true">
                    <path
                      d="m5 12.5 4.2 4.2L19 7"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {item.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-8">
          <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
            Built-in roles
          </p>
          <div className="flex flex-wrap gap-2">
            {ROLE_META.map((role) => (
              <span
                key={role.key}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10"
              >
                <span className={`size-1.5 rounded-full ${role.dot}`} />
                {role.label}
              </span>
            ))}
          </div>
          <p className="mt-5 text-[11px] text-slate-500">
            © Quezon City University · QCUMPS v0.1
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex items-center justify-center overflow-hidden px-5 py-4 sm:px-8 lg:py-5">
        <div className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-indigo-300/25 blur-3xl dark:bg-indigo-700/20" />
        <div className="pointer-events-none absolute bottom-0 -left-16 size-72 rounded-full bg-violet-300/20 blur-3xl dark:bg-violet-800/20" />

        <div className="relative w-full max-w-md">
          <div className="mb-4 flex items-center gap-3 lg:hidden">
            <Image
              src="/qcu-logo.png"
              alt="Quezon City University logo"
              width={40}
              height={40}
              loading="eager"
              className="size-10 rounded-full object-contain shadow-lg shadow-indigo-500/30"
            />
            <div>
              <p className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                QCUMPS
              </p>
              <p className="text-[10px] tracking-[0.16em] text-slate-400 uppercase">
                QCU Multi-Purpose System
              </p>
            </div>
          </div>

          <AuthForm />
        </div>
      </main>
    </div>
  );
}
