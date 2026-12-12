import { getDb } from "@/lib/db";
import type { Schedule } from "@/models/schedule.model";

export type AttendanceStatus = "present" | "late" | "absent";

export interface AttendanceRecord {
  id: number;
  user_id: number;
  schedule_id: number;
  status: AttendanceStatus;
  marked_at: string;
  user_name?: string;
  username?: string;
  schedule_title?: string;
  room?: string;
  start_time?: string;
}

export interface SessionWithAttendance extends Schedule {
  attendance_status: AttendanceStatus | null;
  marked_at: string | null;
}

export const AttendanceModel = {
  listSessionsForUser(userId: number): SessionWithAttendance[] {
    const db = getDb();
    return db
      .prepare(
        `SELECT s.id, s.title, s.description, s.room, s.start_time, s.end_time,
                s.created_by, s.created_at,
                a.status AS attendance_status, a.marked_at
         FROM schedules s
         LEFT JOIN attendance a ON a.schedule_id = s.id AND a.user_id = ?
         ORDER BY s.start_time ASC`
      )
      .all(userId) as unknown as SessionWithAttendance[];
  },

  mark(
    userId: number,
    scheduleId: number,
    status: AttendanceStatus
  ): AttendanceRecord {
    const db = getDb();
    db.prepare(
      `INSERT INTO attendance (user_id, schedule_id, status)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, schedule_id)
       DO UPDATE SET status = excluded.status, marked_at = datetime('now')`
    ).run(userId, scheduleId, status);

    return db
      .prepare(
        `SELECT id, user_id, schedule_id, status, marked_at
         FROM attendance WHERE user_id = ? AND schedule_id = ?`
      )
      .get(userId, scheduleId) as unknown as AttendanceRecord;
  },

  listForUser(userId: number): AttendanceRecord[] {
    const db = getDb();
    return db
      .prepare(
        `SELECT a.id, a.user_id, a.schedule_id, a.status, a.marked_at,
                u.full_name AS user_name, u.username,
                s.title AS schedule_title, s.room, s.start_time
         FROM attendance a
         JOIN users u ON a.user_id = u.id
         JOIN schedules s ON a.schedule_id = s.id
         WHERE a.user_id = ?
         ORDER BY a.marked_at DESC`
      )
      .all(userId) as unknown as AttendanceRecord[];
  },

  listAll(): AttendanceRecord[] {
    const db = getDb();
    return db
      .prepare(
        `SELECT a.id, a.user_id, a.schedule_id, a.status, a.marked_at,
                u.full_name AS user_name, u.username,
                s.title AS schedule_title, s.room, s.start_time
         FROM attendance a
         JOIN users u ON a.user_id = u.id
         JOIN schedules s ON a.schedule_id = s.id
         ORDER BY a.marked_at DESC
         LIMIT 100`
      )
      .all() as unknown as AttendanceRecord[];
  },

  countsForUser(userId: number): Record<AttendanceStatus, number> {
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT status, COUNT(*) as count FROM attendance WHERE user_id = ? GROUP BY status"
      )
      .all(userId) as unknown as { status: AttendanceStatus; count: number }[];

    const counts: Record<AttendanceStatus, number> = {
      present: 0,
      late: 0,
      absent: 0,
    };
    for (const row of rows) {
      counts[row.status] = row.count;
    }
    return counts;
  },
};
