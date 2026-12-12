import { RoleModel, type RoleName } from "@/models/role.model";
import { UserModel, type UserWithRole } from "@/models/user.model";

export type Permission =
  | "data:create"
  | "data:set"
  | "schedule:read"
  | "schedule:create"
  | "schedule:delete"
  | "settings:manage"
  | "attendance:access";

const ADMIN2_PERMISSIONS: Permission[] = [
  "data:set",
  "schedule:read",
  "schedule:delete",
  "settings:manage",
  "attendance:access",
];

const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  admin1: ["data:create", "schedule:read", "schedule:create", "attendance:access"],
  admin2: ADMIN2_PERMISSIONS,
  department: ADMIN2_PERMISSIONS,
  staff: ADMIN2_PERMISSIONS,
  student: ["attendance:access"],
};

export function hasPermission(role: RoleName, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export const AuthController = {
  login(username: string, password: string): { user: UserWithRole } | { error: string; status: number } {
    if (!username.trim() || !password) {
      return { error: "Username and password are required.", status: 400 };
    }

    const user = UserModel.verifyCredentials(username.trim(), password);
    if (!user) {
      return { error: "Invalid username or password.", status: 401 };
    }

    return { user };
  },

  register(input: {
    username: string;
    fullName: string;
    password: string;
    roleName: RoleName;
  }): { user: UserWithRole } | { error: string; status: number } {
    if (!input.username.trim() || !input.fullName.trim() || input.password.length < 6) {
      return {
        error: "Username, full name, and a password of at least 6 characters are required.",
        status: 400,
      };
    }

    const existing = UserModel.findByUsername(input.username.trim());
    if (existing) {
      return { error: "Username is already taken.", status: 409 };
    }

    const role = RoleModel.findByName(input.roleName);
    if (!role) {
      return { error: `Unknown role: ${input.roleName}`, status: 400 };
    }

    const user = UserModel.create({
      username: input.username,
      fullName: input.fullName,
      password: input.password,
      roleId: role.id,
    });

    return { user };
  },
};
