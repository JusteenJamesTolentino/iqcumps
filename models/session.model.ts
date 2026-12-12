import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import type { UserWithRole } from "@/models/user.model";

export const SESSION_COOKIE_NAME = "qcumps_session";
const REMEMBERED_DURATION_DAYS = 7;
const SESSION_DURATION_HOURS = 12;

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export interface CreatedSession {
  token: string;
  expiresAt: Date;
  remembered: boolean;
}

export const SessionModel = {
  create(userId: number, remembered = true): CreatedSession {
    const db = getDb();
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const durationMs = remembered
      ? REMEMBERED_DURATION_DAYS * 24 * 60 * 60 * 1000
      : SESSION_DURATION_HOURS * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + durationMs);

    // Opportunistically clean expired sessions
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(
      new Date().toISOString()
    );

    db.prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
    ).run(tokenHash, userId, expiresAt.toISOString());

    return { token, expiresAt, remembered };
  },

  findUserByToken(rawToken: string): UserWithRole | null {
    if (!rawToken) return null;
    const db = getDb();
    const tokenHash = hashToken(rawToken);
    const nowIso = new Date().toISOString();

    const row = db
      .prepare(
        `SELECT u.id, u.username, u.full_name, u.role_id, u.created_at,
                r.name AS role_name, s.expires_at
         FROM sessions s
         JOIN users u ON s.user_id = u.id
         JOIN roles r ON u.role_id = r.id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash) as unknown as
      | (UserWithRole & { expires_at: string })
      | undefined;

    if (!row) {
      return null;
    }

    if (row.expires_at <= nowIso) {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
      return null;
    }

    const { expires_at: _, ...user } = row;
    return user;
  },

  deleteByToken(rawToken: string): void {
    if (!rawToken) return;
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
      hashToken(rawToken)
    );
  },

  deleteAllForUser(userId: number): void {
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  },
};
