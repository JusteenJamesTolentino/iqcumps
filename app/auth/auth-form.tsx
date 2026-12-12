"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROLE_META } from "@/lib/roles";
import type { RoleName } from "@/models/role.model";

type Mode = "login" | "register";
type RoleSelection = RoleName | "auto";

interface AuthFormProps {
  initialRole?: RoleSelection;
}

export default function AuthForm({ initialRole = "auto" }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<RoleSelection>(initialRole);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    if (next === "register" && role === "auto") {
      setRole("student");
    }
  }

  function fillDemo(demoUsername: string, demoPassword: string, demoRole: RoleName) {
    setMode("login");
    setUsername(demoUsername);
    setPassword(demoPassword);
    setRole(demoRole);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!username.trim()) {
      setError("Username is required.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }
    if (mode === "register") {
      if (!fullName.trim()) {
        setError("Full name is required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? {
              username: username.trim(),
              password,
              role: role === "auto" ? undefined : role,
              remember,
            }
          : {
              username: username.trim(),
              fullName: fullName.trim(),
              password,
            };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as
        | { redirectTo?: string; error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "Unable to sign in. Please try again.");
        setLoading(false);
        return;
      }

      router.push(data?.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Cannot reach the local server. Make sure the app is running.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md animate-qc-rise">
      <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-7 shadow-[0_24px_70px_-30px_rgba(15,23,42,0.45)] backdrop-blur sm:p-9 dark:border-white/10 dark:bg-slate-900/80">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-indigo-600 uppercase dark:text-indigo-400">
              {mode === "login" ? "Account access" : "New account"}
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[27px] dark:text-white">
              {mode === "login" ? "Welcome back" : "Create an account"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {mode === "login"
                ? "Sign in with your QCUMPS username."
                : "Create an attendance-only student account."}
            </p>
          </div>
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/30">
            QC
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => switchMode("login")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => switchMode("register")}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300">
              {mode === "login" ? "Sign in as" : "Account type"}
            </legend>
            {mode === "login" ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRole("auto")}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${
                      role === "auto"
                        ? "bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white"
                        : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:ring-white/15 dark:hover:bg-white/5"
                    }`}
                  >
                    Auto
                  </button>
                  {ROLE_META.map((meta) => {
                    const active = role === meta.key;
                    return (
                      <button
                        key={meta.key}
                        type="button"
                        onClick={() => setRole(meta.key)}
                        title={meta.description}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${
                          active
                            ? `bg-gradient-to-r ${meta.accent} text-white ring-transparent shadow-sm`
                            : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:ring-white/15 dark:hover:bg-white/5"
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 min-h-4 text-xs text-slate-400 dark:text-slate-500">
                  {role === "auto"
                    ? "Role is detected from the matched account."
                    : ROLE_META.find((meta) => meta.key === role)?.description}
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 dark:border-rose-400/20 dark:bg-rose-500/10">
                  <span className="size-2 rounded-full bg-rose-500" />
                  <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    Student
                  </span>
                  <span className="ml-auto text-[10px] text-rose-500/80 dark:text-rose-300/70">
                    self-registration
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                  New accounts start with attendance-only access. Admin, department,
                  and staff roles are provisioned by an administrator.
                </p>
              </>
            )}
          </fieldset>

          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300"
            >
              Username
            </label>
            <div className="group relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-slate-400">
                <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                  <path
                    d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. student"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          {mode === "register" && (
            <div className="animate-qc-fade">
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300"
              >
                Full name
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-slate-400">
                  <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                    <path
                      d="M4 20v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center text-slate-400">
                <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                  <path
                    d="M7 10V8a5 5 0 0 1 10 0v2m-9 0h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-11 pl-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-slate-400 transition hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:text-slate-200"
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                    <path
                      d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M6.6 6.7C4.6 8 3 10 2.2 12c1.4 3.5 5 6 9.8 6 1.9 0 3.6-.5 5.1-1.4M14 5.3A10 10 0 0 0 12 5c4.8 0 8.4 2.5 9.8 6a12 12 0 0 1-2 3.1"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                    <path
                      d="M2.2 12C3.6 8.5 7.2 6 12 6s8.4 2.5 9.8 6c-1.4 3.5-5 6-9.8 6s-8.4-2.5-9.8-6Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500 select-none dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="size-4 rounded border-slate-300 text-indigo-600 accent-indigo-600"
                />
                Keep me signed in
              </label>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                7-day local session
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="animate-qc-fade flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <svg viewBox="0 0 24 24" fill="none" className="mt-0.5 size-4 shrink-0" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                <path d="M12 7.5v5.5M12 16.5h.01" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group relative flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                {mode === "login" ? "Signing in…" : "Creating account…"}
              </>
            ) : (
              <>
                {mode === "login" ? "Sign in" : "Create account"}
                <svg viewBox="0 0 24 24" fill="none" className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true">
                  <path d="M5 12h14m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>
        </form>

        {mode === "login" && (
          <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-white/10">
            <p className="mb-2.5 text-[11px] font-semibold tracking-[0.18em] text-slate-400 uppercase dark:text-slate-500">
              Offline demo accounts
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {ROLE_META.map((meta) => (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() => fillDemo(meta.demoUsername, meta.demoPassword, meta.key)}
                  className="group flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-400/40 dark:hover:bg-white/10"
                >
                  <span className={`size-2 rounded-full ${meta.dot}`} />
                  <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {meta.label}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
              Every demo account uses the password <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-white/10 dark:text-slate-300">admin123</code>
            </p>
          </div>
        )}
      </div>

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-slate-400 dark:text-slate-500">
        <svg viewBox="0 0 24 24" fill="none" className="size-3.5" aria-hidden="true">
          <path
            d="M12 3c4 2.5 6 6 6 9.5S15.5 19 12 21c-3.5-2-6-5-6-8.5S8 5.5 12 3Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
        Offline-first · SQLite on this device · No cloud required
      </p>
    </div>
  );
}
