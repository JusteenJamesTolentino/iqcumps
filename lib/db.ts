import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "qcumps.db");
const SCHEMA_VERSION = 5;

declare global {
  var __qcumpsDb: DatabaseSync | undefined;
  var __qcumpsSchemaVersion: number | undefined;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function initializeDatabase(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      room TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      schedule_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('present', 'late', 'absent')),
      marked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, schedule_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE
    );
  `);

  const upsertRole = db.prepare(`
    INSERT INTO roles (name, description)
    VALUES (?, ?)
    ON CONFLICT(name) DO UPDATE SET description = excluded.description
  `);
  upsertRole.run("admin1", "Creates system data and base schedules");
  upsertRole.run("admin2", "Sets and configures system data");
  upsertRole.run("department", "Same privileges as admin2 (sets and configures data)");
  upsertRole.run("staff", "Same privileges as admin2 (sets and configures data)");
  upsertRole.run("student", "Can only access the attendance system");
  upsertRole.run("developer", "Full access to all existing system features");

  // Migrate any legacy roles from initial bootstrap if present
  const admin1Role = db
    .prepare("SELECT id FROM roles WHERE name = ?")
    .get("admin1") as { id: number } | undefined;
  const deptRole = db
    .prepare("SELECT id FROM roles WHERE name = ?")
    .get("department") as { id: number } | undefined;

  if (admin1Role) {
    db.prepare(
      "UPDATE users SET role_id = ? WHERE role_id IN (SELECT id FROM roles WHERE name = 'admin')"
    ).run(admin1Role.id);
    db.prepare("UPDATE users SET username = 'admin1', full_name = 'QCUMPS Admin 1' WHERE username = 'admin' AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin1')").run();
  }
  if (deptRole) {
    db.prepare(
      "UPDATE users SET role_id = ? WHERE role_id IN (SELECT id FROM roles WHERE name = 'faculty')"
    ).run(deptRole.id);
  }
  db.prepare("DELETE FROM roles WHERE name NOT IN ('admin1', 'admin2', 'department', 'staff', 'student', 'developer')").run();

  // Seed default offline accounts per role (only if username does not already exist)
  const seedUsers: Array<{
    username: string;
    fullName: string;
    password: string;
    roleName: string;
  }> = [
    { username: "admin1", fullName: "Alex Dizon", password: "admin123", roleName: "admin1" },
    { username: "admin2", fullName: "Bea Salazar", password: "admin123", roleName: "admin2" },
    { username: "department", fullName: "Cara Mendoza", password: "admin123", roleName: "department" },
    { username: "staff", fullName: "Dino Villanueva", password: "admin123", roleName: "staff" },
    { username: "student", fullName: "Ella Navarro", password: "admin123", roleName: "student" },
  ];

  const legacyDemoNames: Array<[username: string, oldName: string, newName: string]> = [
    ["admin1", "QCUMPS Data Creator (Admin 1)", "Alex Dizon"],
    ["admin2", "QCUMPS Configurator (Admin 2)", "Bea Salazar"],
    ["department", "QCU Department Coordinator", "Cara Mendoza"],
    ["staff", "QCU Academic Staff", "Dino Villanueva"],
    ["student", "QCU Student Portal User", "Ella Navarro"],
  ];

  const findRole = db.prepare("SELECT id FROM roles WHERE name = ?");
  const checkUser = db.prepare("SELECT id FROM users WHERE username = ?");
  const insertUser = db.prepare(
    "INSERT INTO users (username, full_name, password_hash, role_id) VALUES (?, ?, ?, ?)"
  );

  for (const seed of seedUsers) {
    const existing = checkUser.get(seed.username) as { id: number } | undefined;
    if (!existing) {
      const role = findRole.get(seed.roleName) as { id: number } | undefined;
      if (role) {
        insertUser.run(seed.username, seed.fullName, hashPassword(seed.password), role.id);
      }
    }
  }

  // Refresh display names only for untouched bootstrap demo accounts
  const updateLegacyName = db.prepare(
    "UPDATE users SET full_name = ? WHERE username = ? AND full_name = ?"
  );
  for (const [username, oldName, newName] of legacyDemoNames) {
    updateLegacyName.run(newName, username, oldName);
  }

  // Seed demo class sessions so the attendance system has something to show
  const scheduleCount = db
    .prepare("SELECT COUNT(*) as count FROM schedules")
    .get() as { count: number };

  if (scheduleCount.count === 0) {
    const creator = db
      .prepare(
        "SELECT u.id FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name = 'admin1' ORDER BY u.id LIMIT 1"
      )
      .get() as { id: number } | undefined;

    if (creator) {
      const day = new Date();
      const at = (hour: number, minute = 0) => {
        const date = new Date(day);
        date.setHours(hour, minute, 0, 0);
        return date.toISOString();
      };

      const insertSchedule = db.prepare(
        `INSERT INTO schedules (title, description, room, start_time, end_time, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`
      );

      insertSchedule.run(
        "Data Structures — CS 201",
        "Lecture on trees, graphs, and traversal algorithms.",
        "Room 304, Main Building",
        at(8, 0),
        at(9, 30),
        creator.id
      );
      insertSchedule.run(
        "Web Systems — IT 312",
        "Hands-on lab for server-side rendering and local databases.",
        "Computer Lab 2",
        at(10, 0),
        at(11, 30),
        creator.id
      );
      insertSchedule.run(
        "Capstone Consultation",
        "Weekly progress review with the project adviser.",
        "Faculty Room 1",
        at(13, 30),
        at(15, 0),
        creator.id
      );
    }
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__qcumpsDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    globalThis.__qcumpsDb = new DatabaseSync(DB_PATH);
  }

  if (globalThis.__qcumpsSchemaVersion !== SCHEMA_VERSION) {
    initializeDatabase(globalThis.__qcumpsDb);
    globalThis.__qcumpsSchemaVersion = SCHEMA_VERSION;
  }

  return globalThis.__qcumpsDb;
}
