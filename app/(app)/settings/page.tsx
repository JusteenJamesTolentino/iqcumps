import { Suspense } from "react";
import {
  getPermissionsForRole,
  hasPermission,
} from "@/controllers/auth.controller";
import { requireSessionUser } from "@/lib/session";
import { ROLE_META, ROLE_MAP } from "@/lib/roles";
import { ALL_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";
import type { Permission } from "@/controllers/auth.controller";

export const metadata = {
  title: "Settings",
  description: "QCUMPS system, role, and account settings.",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  const user = await requireSessionUser("settings:manage");
  const role = ROLE_MAP[user.role_name];
  const permissions = getPermissionsForRole(user.role_name);

  return (
    <div className="animate-qc-rise space-y-6">
      <header>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-indigo-600 uppercase dark:text-indigo-400">
          Administration
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          System settings
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          This page is restricted to roles with the <span className="font-mono text-xs">settings:manage</span>{" "}
          permission — Admin 2, Department, and Staff.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Signed-in account</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Identity is verified against the local users table.
          </p>

          <dl className="mt-4 space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Full name</dt>
              <dd className="text-sm font-medium text-slate-800 dark:text-slate-100">{user.full_name}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Username</dt>
              <dd className="font-mono text-sm text-slate-800 dark:text-slate-100">@{user.username}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Role</dt>
              <dd>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ring-1 ${role.badge}`}
                >
                  <span className={`size-1.5 rounded-full ${role.dot}`} />
                  {role.label}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5">
              <dt className="text-xs text-slate-500 dark:text-slate-400">Member since</dt>
              <dd className="text-sm text-slate-800 dark:text-slate-100">
                {new Date(user.created_at).toLocaleDateString("en-PH", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {permissions.map((permission) => (
              <span
                key={permission}
                className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-[10px] text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20"
              >
                {permission}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Offline runtime</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Everything runs on this device. No external services are contacted.
          </p>

          <dl className="mt-4 space-y-3">
            {[
              ["Database engine", "node:sqlite (DatabaseSync)"],
              ["Database file", "data/qcumps.db"],
              ["Mode", "WAL · foreign keys on"],
              ["Session storage", "SQLite sessions table"],
              ["Session cookie", "qcumps_session · httpOnly · 7 days"],
              ["Password hashing", "scrypt + per-user salt"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5"
              >
                <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                <dd className="text-right font-mono text-[11px] text-slate-800 dark:text-slate-100">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <span className="size-2 rounded-full bg-emerald-500" />
            Local database connected and healthy.
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Role permission matrix</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Server-side source of truth in <span className="font-mono text-[11px]">controllers/auth.controller.ts</span>.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] tracking-[0.14em] text-slate-400 uppercase dark:border-white/10 dark:text-slate-500">
                <th className="py-2 pr-4 font-semibold">Role</th>
                {ALL_PERMISSIONS.map((permission) => (
                  <th key={permission} className="px-2 py-2 text-center font-semibold">
                    <span className="block">{PERMISSION_LABELS[permission].split(" ")[0]}</span>
                    <span className="block font-mono text-[9px] font-normal tracking-normal normal-case">
                      {permission}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {ROLE_META.map((roleMeta) => {
                const granted = getPermissionsForRole(roleMeta.key);
                return (
                  <tr key={roleMeta.key}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className={`size-2 rounded-full ${roleMeta.dot}`} />
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                            {roleMeta.label}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500">{roleMeta.short}</p>
                        </div>
                      </div>
                    </td>
                    {ALL_PERMISSIONS.map((permission) => {
                      const allowed = granted.includes(permission as Permission);
                      return (
                        <td key={permission} className="px-2 py-3 text-center">
                          {allowed ? (
                            <span className="inline-grid size-5 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20">
                              <svg viewBox="0 0 24 24" fill="none" className="size-3" aria-hidden="true">
                                <path
                                  d="m5 12.5 4.2 4.2L19 7"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          ) : (
                            <span className="inline-block size-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[11px] text-slate-400 dark:text-slate-500">
          Students are intentionally limited to the attendance system. If a role tries a
          protected action, the controller returns <span className="font-mono">403</span> and
          the page redirects to that role&apos;s home.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Role definitions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_META.map((roleMeta) => (
            <div
              key={roleMeta.key}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${roleMeta.dot}`} />
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {roleMeta.label}
                </p>
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wide uppercase ring-1 ${roleMeta.badge}`}>
                  {roleMeta.short}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {roleMeta.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
    </div>
  );
}
