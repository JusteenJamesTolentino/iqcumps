"use client";

import { useMemo, useState } from "react";
import type { AttendanceOverview } from "@/controllers/attendance.controller";
import type {
  AttendanceRecord,
  AttendanceStatus,
  SessionWithAttendance,
} from "@/models/attendance.model";

interface AttendanceBoardProps {
  initial: AttendanceOverview;
  userName: string;
  roleLabel: string;
  roleBadge: string;
  roleDot: string;
}

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; active: string; idle: string }
> = {
  present: {
    label: "Present",
    active: "bg-emerald-600 text-white ring-emerald-600 shadow-sm shadow-emerald-600/20",
    idle: "bg-white text-emerald-700 ring-emerald-200 hover:bg-emerald-50 dark:bg-transparent dark:text-emerald-300 dark:ring-emerald-400/25 dark:hover:bg-emerald-500/10",
  },
  late: {
    label: "Late",
    active: "bg-amber-500 text-white ring-amber-500 shadow-sm shadow-amber-500/20",
    idle: "bg-white text-amber-700 ring-amber-200 hover:bg-amber-50 dark:bg-transparent dark:text-amber-300 dark:ring-amber-400/25 dark:hover:bg-amber-500/10",
  },
  absent: {
    label: "Absent",
    active: "bg-rose-600 text-white ring-rose-600 shadow-sm shadow-rose-600/20",
    idle: "bg-white text-rose-700 ring-rose-200 hover:bg-rose-50 dark:bg-transparent dark:text-rose-300 dark:ring-rose-400/25 dark:hover:bg-rose-500/10",
  },
};

const STATUS_BADGE: Record<AttendanceStatus, string> = {
  present: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  late: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20",
  absent: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20",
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

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function AttendanceBoard({
  initial,
  userName,
  roleLabel,
  roleBadge,
  roleDot,
}: AttendanceBoardProps) {
  const [sessions, setSessions] = useState<SessionWithAttendance[]>(initial.sessions);
  const [records, setRecords] = useState<AttendanceRecord[]>(initial.records);
  const [teamRecords, setTeamRecords] = useState<AttendanceRecord[]>(
    initial.teamRecords ?? []
  );
  const [canViewTeam] = useState(initial.canViewTeam);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const totals: Record<AttendanceStatus, number> = { present: 0, late: 0, absent: 0 };
    for (const record of records) {
      totals[record.status] += 1;
    }
    return totals;
  }, [records]);

  const markedCount = counts.present + counts.late + counts.absent;
  const completion = sessions.length
    ? Math.round((markedCount / sessions.length) * 100)
    : 0;

  async function mark(session: SessionWithAttendance, status: AttendanceStatus) {
    if (session.attendance_status === status || savingId !== null) return;

    setSavingId(session.id);
    setError(null);

    const previousSessions = sessions;
    const previousStatus = session.attendance_status;

    // Optimistic update
    setSessions((current) =>
      current.map((item) =>
        item.id === session.id
          ? { ...item, attendance_status: status, marked_at: new Date().toISOString() }
          : item
      )
    );

    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId: session.id, status }),
      });
      const data = (await response.json().catch(() => null)) as
        | { record?: AttendanceRecord; error?: string }
        | null;

      if (!response.ok || !data?.record) {
        throw new Error(data?.error ?? "Could not save attendance.");
      }

      const record = data.record;
      setRecords((current) => {
        const without = current.filter((item) => item.schedule_id !== record.schedule_id);
        return [
          {
            ...record,
            schedule_title: session.title,
            room: session.room,
            start_time: session.start_time,
            user_name: userName,
          },
          ...without,
        ];
      });

      if (canViewTeam) {
        setTeamRecords((current) => {
          const without = current.filter(
            (item) => !(item.user_id === record.user_id && item.schedule_id === record.schedule_id)
          );
          return [
            {
              ...record,
              schedule_title: session.title,
              room: session.room,
              start_time: session.start_time,
              user_name: userName,
              username: "you",
            },
            ...without,
          ];
        });
      }
    } catch (thrown) {
      setSessions(previousSessions);
      setError(
        thrown instanceof Error
          ? thrown.message
          : "Could not save attendance. Please try again."
      );
      void previousStatus;
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="animate-qc-rise space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[#0b1020] px-6 py-7 text-white shadow-xl shadow-slate-900/10 sm:px-8">
        <div className="absolute inset-0 bg-qc-grid opacity-50" />
        <div className="absolute -top-20 right-0 size-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-indigo-300 uppercase">
              Attendance system
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              {userName}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ring-1 ${roleBadge}`}
              >
                <span className={`size-1.5 rounded-full ${roleDot}`} />
                {roleLabel}
              </span>
              <span className="text-xs text-slate-400">
                Mark each class session below. Changes save to the local database instantly.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
                Completed
              </p>
              <p className="text-2xl font-semibold">{completion}%</p>
            </div>
            <div
              className="relative grid size-16 place-items-center rounded-full"
              style={{
                background: `conic-gradient(#34d399 ${completion * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
              }}
              aria-hidden="true"
            >
              <span className="grid size-12 place-items-center rounded-full bg-[#0b1020] text-xs font-semibold">
                {markedCount}/{sessions.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {(["present", "late", "absent"] as AttendanceStatus[]).map((status) => (
          <div
            key={status}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase dark:text-slate-500">
                {STATUS_META[status].label}
              </p>
              <span className={`size-2 rounded-full ${
                status === "present" ? "bg-emerald-500" : status === "late" ? "bg-amber-500" : "bg-rose-500"
              }`} />
            </div>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {counts[status]}
            </p>
          </div>
        ))}
      </section>

      {error && (
        <div
          role="alert"
          className="animate-qc-fade rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Class sessions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap a status to record your attendance.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-500 uppercase dark:bg-white/10 dark:text-slate-300">
            {sessions.length} sessions
          </span>
        </div>

        {sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
            No class sessions have been created yet.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {sessions.map((session) => {
              const saving = savingId === session.id;
              return (
                <li
                  key={session.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-indigo-200 dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-400/30"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                          {session.title}
                        </p>
                        {session.attendance_status && (
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wide uppercase ring-1 ${STATUS_BADGE[session.attendance_status]}`}
                          >
                            {STATUS_META[session.attendance_status].label}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-indigo-600 dark:text-indigo-300">
                          {formatTime(session.start_time)} – {formatTime(session.end_time)}
                        </span>
                        <span>·</span>
                        <span>{formatDate(session.start_time)}</span>
                        <span>·</span>
                        <span>{session.room}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {(["present", "late", "absent"] as AttendanceStatus[]).map((status) => {
                        const active = session.attendance_status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            disabled={saving}
                            onClick={() => mark(session, status)}
                            className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ring-1 transition disabled:cursor-wait disabled:opacity-60 ${
                              active ? STATUS_META[status].active : STATUS_META[status].idle
                            }`}
                          >
                            {saving && active ? "Saving…" : STATUS_META[status].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          My recent activity
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Latest attendance marks saved on this device.
        </p>

        {records.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
            Nothing marked yet — your records will appear here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
            {records.slice(0, 6).map((record) => (
              <li key={record.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-700 dark:text-slate-200">
                    {record.schedule_title ?? `Session #${record.schedule_id}`}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {record.room} · marked {new Date(record.marked_at).toLocaleString("en-PH")}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ring-1 ${STATUS_BADGE[record.status]}`}
                >
                  {STATUS_META[record.status].label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canViewTeam && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Team attendance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visible to admin, department, and staff roles.
              </p>
            </div>
          </div>
          {teamRecords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
              No attendance has been recorded by any account yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] tracking-[0.14em] text-slate-400 uppercase dark:border-white/10 dark:text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Account</th>
                    <th className="py-2 pr-3 font-semibold">Session</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Marked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {teamRecords.slice(0, 12).map((record) => (
                    <tr key={`${record.user_id}-${record.schedule_id}`}>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                            {initials(record.user_name ?? record.username ?? "?")}
                          </span>
                          <span className="truncate text-slate-700 dark:text-slate-200">
                            {record.user_name ?? record.username}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-48 truncate py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {record.schedule_title}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wide uppercase ring-1 ${STATUS_BADGE[record.status]}`}
                        >
                          {STATUS_META[record.status].label}
                        </span>
                      </td>
                      <td className="py-2.5 text-[11px] text-slate-400 dark:text-slate-500">
                        {new Date(record.marked_at).toLocaleString("en-PH")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
