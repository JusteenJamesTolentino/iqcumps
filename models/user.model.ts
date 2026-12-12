import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db";
import type { RoleName } from "@/models/role.model";

export interface User {
  id: number;
  username: string;
  full_name: string;
  role_id: number;
  created_at: string;
}

export interface UserWithRole extends User {
  role_name: RoleName;
}

interface UserAuthRow extends UserWithRole {
  password_hash: string;
}

export interface CreateUserInput {
  username: string;
  fullName: string;
  password: string;
  roleId: number;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function verifyHash(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derivedKey = scryptSync(password, salt, 64);
  const storedKey = Buffer.from(keyHex, "hex");
  if (derivedKey.length !== storedKey.length) return false;
  return timingSafeEqual(derivedKey, storedKey);
}

export const UserModel = {
  findAll(): UserWithRole[] {
    const db = getDb();
    return db
      .prepare(
        `SELECT u.id, u.username, u.full_name, u.role_id, u.created_at, r.name AS role_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         ORDER BY u.id ASC`
      )
      .all() as unknown as UserWithRole[];
  },

  findById(id: number): UserWithRole | undefined {
    const db = getDb();
    return db
      .prepare(
        `SELECT u.id, u.username, u.full_name, u.role_id, u.created_at, r.name AS role_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.id = ?`
      )
      .get(id) as unknown as UserWithRole | undefined;
  },

  findByUsername(username: string): UserWithRole | undefined {
    const db = getDb();
    return db
      .prepare(
        `SELECT u.id, u.username, u.full_name, u.role_id, u.created_at, r.name AS role_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.username = ?`
      )
      .get(username) as unknown as UserWithRole | undefined;
  },

  verifyCredentials(username: string, password: string): UserWithRole | null {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT u.id, u.username, u.full_name, u.password_hash, u.role_id, u.created_at, r.name AS role_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.username = ?`
      )
      .get(username) as unknown as UserAuthRow | undefined;

    if (!row || !verifyHash(password, row.password_hash)) {
      return null;
    }

    const { password_hash: _, ...user } = row;
    return user;
  },

  create(input: CreateUserInput): UserWithRole {
    const db = getDb();
    const result = db
      .prepare(
        "INSERT INTO users (username, full_name, password_hash, role_id) VALUES (?, ?, ?, ?)"
      )
      .run(
        input.username.trim(),
        input.fullName.trim(),
        hashPassword(input.password),
        input.roleId
      );

    return this.findById(Number(result.lastInsertRowid))!;
  },
};
