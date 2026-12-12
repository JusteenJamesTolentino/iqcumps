import { getDb } from "@/lib/db";

export interface Schedule {
  id: number;
  title: string;
  description: string;
  room: string;
  start_time: string;
  end_time: string;
  created_by: number;
  created_at: string;
  creator_name?: string;
}

export interface CreateScheduleInput {
  title: string;
  description?: string;
  room: string;
  startTime: string;
  endTime: string;
  createdBy: number;
}

export const ScheduleModel = {
  findAll(): Schedule[] {
    const db = getDb();
    return db
      .prepare(
        `SELECT s.id, s.title, s.description, s.room, s.start_time, s.end_time,
                s.created_by, s.created_at, u.full_name AS creator_name
         FROM schedules s
         LEFT JOIN users u ON s.created_by = u.id
         ORDER BY s.start_time ASC`
      )
      .all() as unknown as Schedule[];
  },

  findById(id: number): Schedule | undefined {
    const db = getDb();
    return db
      .prepare(
        `SELECT s.id, s.title, s.description, s.room, s.start_time, s.end_time,
                s.created_by, s.created_at, u.full_name AS creator_name
         FROM schedules s
         LEFT JOIN users u ON s.created_by = u.id
         WHERE s.id = ?`
      )
      .get(id) as unknown as Schedule | undefined;
  },

  create(input: CreateScheduleInput): Schedule {
    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO schedules (title, description, room, start_time, end_time, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.title.trim(),
        (input.description ?? "").trim(),
        input.room.trim(),
        input.startTime,
        input.endTime,
        input.createdBy
      );

    return this.findById(Number(result.lastInsertRowid))!;
  },

  delete(id: number): boolean {
    const db = getDb();
    const result = db.prepare("DELETE FROM schedules WHERE id = ?").run(id);
    return Number(result.changes) > 0;
  },
};
