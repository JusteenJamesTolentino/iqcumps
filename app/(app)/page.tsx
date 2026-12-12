import { Suspense } from "react";
import Link from "next/link";
import { getPermissionsForRole, hasPermission } from "@/controllers/auth.controller";
import { requireSessionUser } from "@/lib/session";
import { ROLE_MAP } from "@/lib/roles";
import { ALL_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";
import { ScheduleModel } from "@/models/schedule.model";

export const metadata = {
  title: "Dashboard",
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function Home() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  const user = await requireSessionUser();
  const role = ROLE_MAP[user.role_name];
  const permissions = getPermissionsForRole(user.role_name);
  const sessions = hasPermission(user.role_name, "schedule:read")
    ? ScheduleModel.findAll().slice(0, 4)
    : [];

  return (
    <div className="animate-qc-rise space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#0b1020] px-6 py-8 text-white shadow-xl shadow-slate-900/10 sm:px-9 sm:py-10">
        <div className="absolute inset-0 bg-qc-grid opacity-50" />
        <div className="absolute -top-24 -right-16 size-72 rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-indigo-300 uppercase">
              {role.label} workspace
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {user.full_name.split(" ")[0]}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              {role.description} Signed in as{" "}
              <span className="font-mono text-indigo-200">@{user.username}</span> on this
              device&apos;s local database.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {hasPermission(user.role_name, "attendance:access") && (
                <Link
                  href="/attendance"
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-indigo-50"
                >
                  Open attendance
                </Link>
              )}
              {hasPermission(user.role_name, "settings:manage") && (
                <Link
                  href="/settings"
                  className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15"
                >
                  System settings
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4 sm:flex-col sm:items-end">
            <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl font-bold shadow-lg shadow-indigo-900/40">
              {user.full_name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide uppercase ring-1 ${role.badge}`}
            >
              <span className={`size-1.5 rounded-full ${role.dot}`} />
              {role.label}
            </span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Role" value={role.label} hint={role.short} />
        <StatCard label="Permissions" value={String(permissions.length)} hint="granted by role" />
        <StatCard label="Session" value="Active" hint="httpOnly cookie" tone="emerald" />
        <StatCard label="Database" value="SQLite" hint="local file, offline" tone="indigo" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Your access
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enforced by the controller layer on every request.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-500 uppercase dark:bg-white/10 dark:text-slate-300">
              RBAC
            </span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {(ALL_PERMISSIONS).map((permission) => {
              const allowed = permissions.includes(permission);
              return (
                <li key={permission} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-sm text-slate-700 dark:text-slate-200">
                    {PERMISSION_LABELS[permission]}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ring-1 ${
                      allowed
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20"
                        : "bg-slate-50 text-slate-400 ring-slate-200 dark:bg-white/5 dark:text-slate-500 dark:ring-white/10"
                    }`}
                  >
                    <span className={`size-1 rounded-full ${allowed ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
                    {allowed ? "Allowed" : "Denied"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming sessions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sessions.length > 0
                ? "Seeded class sessions in the local database."
                : "Available where your role can read schedules."}
            </p>
          </div>

          {sessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-white/10">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Attendance-only workspace
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Your role can&apos;t read the schedule list.
              </p>
              <Link
                href="/attendance"
                className="mt-4 inline-flex rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                Go to attendance
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-400/30 dark:hover:bg-white/10"
                >
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {session.title}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-indigo-600 dark:text-indigo-300">
                      {formatTime(session.start_time)} – {formatTime(session.end_time)}
                    </span>
                    <span>·</span>
                    <span>{formatDate(session.start_time)}</span>
                    <span>·</span>
                    <span className="truncate">{session.room}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone = "slate",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "slate" | "emerald" | "indigo";
}) {
  const toneClasses = {
    slate: "text-slate-900 dark:text-white",
    emerald: "text-emerald-600 dark:text-emerald-400",
    indigo: "text-indigo-600 dark:text-indigo-400",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase dark:text-slate-500">
        {label}
      </p>
      <p className={`mt-1.5 text-xl font-semibold tracking-tight ${toneClasses}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-56 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-white/5" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
      </div>
    </div>
  );
}
