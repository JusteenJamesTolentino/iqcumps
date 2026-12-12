import { Suspense } from "react";
import { requireSessionUser } from "@/lib/session";
import { AttendanceController } from "@/controllers/attendance.controller";
import { ROLE_MAP } from "@/lib/roles";
import AttendanceBoard from "./attendance-board";
import type { AttendanceOverview } from "@/controllers/attendance.controller";

export const metadata = {
  title: "Attendance",
  description: "Mark and review attendance for QCUMPS class sessions.",
};

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={<AttendanceSkeleton />}>
        <AttendanceContent />
      </Suspense>
    </div>
  );
}

async function AttendanceContent() {
  const user = await requireSessionUser("attendance:access");
  const result = AttendanceController.getOverview(user.id);

  if ("error" in result) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
        {result.error}
      </div>
    );
  }

  const overview: AttendanceOverview = result.overview;

  return (
    <AttendanceBoard
      initial={overview}
      userName={user.full_name}
      roleLabel={ROLE_MAP[user.role_name].label}
      roleBadge={ROLE_MAP[user.role_name].badge}
      roleDot={ROLE_MAP[user.role_name].dot}
    />
  );
}

function AttendanceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-32 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-white/5" />
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/5" />
    </div>
  );
}
