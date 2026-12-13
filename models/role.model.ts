import { getDb } from "@/lib/db";

export type RoleName =
  | "department"
  | "staff"
  | "student"
  | "admin1"
  | "admin2"
  | "developer";

export interface Role {
  id: number;
  name: RoleName;
  description: string;
}

export const RoleModel = {
  findAll(): Role[] {
    const db = getDb();
    return db
      .prepare("SELECT id, name, description FROM roles ORDER BY id ASC")
      .all() as unknown as Role[];
  },

  findById(id: number): Role | undefined {
    const db = getDb();
    return db
      .prepare("SELECT id, name, description FROM roles WHERE id = ?")
      .get(id) as unknown as Role | undefined;
  },

  findByName(name: RoleName): Role | undefined {
    const db = getDb();
    return db
      .prepare("SELECT id, name, description FROM roles WHERE name = ?")
      .get(name) as unknown as Role | undefined;
  },
};
