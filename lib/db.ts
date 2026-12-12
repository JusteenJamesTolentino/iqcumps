import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "qcumps.db");
const SCHEMA_VERSION = 2;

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
  db.prepare("DELETE FROM roles WHERE name NOT IN ('admin1', 'admin2', 'department', 'staff', 'student')").run();

  // Seed default offline accounts per role (only if username does not already exist)
  const seedUsers: Array<{
    username: string;
    fullName: string;
    password: string;
    roleName: string;
  }> = [
    { username: "admin1", fullName: "QCUMPS Data Creator (Admin 1)", password: "password123", roleName: "admin1" },
    { username: "admin2", fullName: "QCUMPS Configurator (Admin 2)", password: "password123", roleName: "admin2" },
    { username: "department", fullName: "QCU Department Coordinator", password: "password123", roleName: "department" },
    { username: "staff", fullName: "QCU Academic Staff", password: "password123", roleName: "staff" },
    { username: "student", fullName: "QCU Student Portal User", password: "password123", roleName: "student" },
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
