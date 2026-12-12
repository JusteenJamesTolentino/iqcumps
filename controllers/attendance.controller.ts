import { hasPermission } from "@/controllers/auth.controller";
import {
  AttendanceModel,
  type AttendanceRecord,
  type AttendanceStatus,
  type SessionWithAttendance,
} from "@/models/attendance.model";
import { ScheduleModel } from "@/models/schedule.model";
import { UserModel } from "@/models/user.model";

const VALID_STATUSES: AttendanceStatus[] = ["present", "late", "absent"];

// node:sqlite returns null-prototype rows; copy them so they can cross the
// Server -> Client Component boundary.
function toPlainRows<T extends object>(rows: T[]): T[] {
  return rows.map((row) => ({ ...row }));
}

export interface AttendanceOverview {
  sessions: SessionWithAttendance[];
  records: AttendanceRecord[];
  teamRecords: AttendanceRecord[] | null;
  counts: Record<AttendanceStatus, number>;
  canViewTeam: boolean;
}

export const AttendanceController = {
  getOverview(
    actorUserId: number
  ): { overview: AttendanceOverview } | { error: string; status: number } {
    const actor = UserModel.findById(actorUserId);
    if (!actor) {
      return { error: "User not found.", status: 404 };
    }
    if (!hasPermission(actor.role_name, "attendance:access")) {
      return {
        error: `Role '${actor.role_name}' cannot access the attendance system.`,
        status: 403,
      };
    }

    const canViewTeam = hasPermission(actor.role_name, "data:set");

    return {
      overview: {
        sessions: toPlainRows(AttendanceModel.listSessionsForUser(actor.id)),
        records: toPlainRows(AttendanceModel.listForUser(actor.id)),
        teamRecords: canViewTeam ? toPlainRows(AttendanceModel.listAll()) : null,
        counts: AttendanceModel.countsForUser(actor.id),
        canViewTeam,
      },
    };
  },

  mark(
    actorUserId: number,
    scheduleId: number,
    status: string
  ):
    | { record: AttendanceRecord }
    | { error: string; status: number } {
    const actor = UserModel.findById(actorUserId);
    if (!actor) {
      return { error: "User not found.", status: 404 };
    }
    if (!hasPermission(actor.role_name, "attendance:access")) {
      return {
        error: `Role '${actor.role_name}' cannot access the attendance system.`,
        status: 403,
      };
    }
    if (!VALID_STATUSES.includes(status as AttendanceStatus)) {
      return { error: "Status must be present, late, or absent.", status: 400 };
    }
    if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
      return { error: "A valid scheduleId is required.", status: 400 };
    }
    if (!ScheduleModel.findById(scheduleId)) {
      return { error: "Schedule not found.", status: 404 };
    }

    return {
      record: AttendanceModel.mark(actor.id, scheduleId, status as AttendanceStatus),
    };
  },
};
