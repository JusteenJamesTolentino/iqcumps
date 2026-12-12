import Link from "next/link";
import { getOptionalSessionUser } from "@/lib/session";
import { hasPermission } from "@/controllers/auth.controller";
import { ROLE_MAP } from "@/lib/roles";
import LogoutButton from "./logout-button";

export default async function Navbar() {
  const user = await getOptionalSessionUser();

  const links = user
    ? [
        { href: "/", label: "Dashboard", show: true },
        { href: "/attendance", label: "Attendance", show: hasPermission(user.role_name, "attendance:access") },
        { href: "/settings", label: "Settings", show: hasPermission(user.role_name, "settings:manage") },
      ].filter((link) => link.show)
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#070b18]/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href={user ? "/" : "/auth"} className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-[11px] font-bold text-white shadow-md shadow-indigo-500/25">
            QC
          </span>
          <span className="hidden sm:block">
            <span className="block text-sm leading-tight font-semibold tracking-tight text-slate-900 dark:text-white">
              QCUMPS
            </span>
            <span className="block text-[9px] leading-tight tracking-[0.16em] text-slate-400 uppercase">
              QCU Multi-Purpose System
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1 dark:border-white/10 dark:bg-white/5">
                <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-bold text-white">
                  {user.full_name
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase())
                    .join("")}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-32 truncate text-xs leading-tight font-semibold text-slate-800 dark:text-slate-100">
                    {user.full_name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 text-[9px] leading-tight font-semibold tracking-wide uppercase ring-1 ${ROLE_MAP[user.role_name].badge}`}
                  >
                    <span className={`size-1 rounded-full ${ROLE_MAP[user.role_name].dot}`} />
                    {ROLE_MAP[user.role_name].label}
                  </span>
                </span>
              </div>
              <LogoutButton />
            </>
          ) : (
            <Link
              href="/auth"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>

      {links.length > 0 && (
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-200/70 px-4 py-2 md:hidden dark:border-white/10">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
