import { RoleModel, type RoleName } from "@/models/role.model";
import { SessionModel, type CreatedSession } from "@/models/session.model";
import { UserModel, type UserWithRole } from "@/models/user.model";
import { ALL_PERMISSIONS } from "@/lib/permissions";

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
  admin1: ["data:create", "schedule:read", "schedule:create"],
  admin2: ADMIN2_PERMISSIONS,
  department: ADMIN2_PERMISSIONS,
  staff: ADMIN2_PERMISSIONS,
  student: ["attendance:access"],
  developer: ALL_PERMISSIONS,
};

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

export function hasPermission(role: RoleName, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getPermissionsForRole(role: RoleName): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function getDefaultRouteForRole(role: RoleName): string {
  if (role === "student") {
    return "/attendance";
  }
  return "/";
}

export const AuthController = {
  login(
    username: string,
    password: string,
    expectedRole?: RoleName,
    remember = true
  ):
    | { user: UserWithRole; session: CreatedSession; redirectTo: string }
    | { error: string; status: number } {
    const normalizedUsername = username.trim().toLowerCase();

    if (!normalizedUsername || !password) {
      return { error: "Username and password are required.", status: 400 };
    }

    // Try normalized lowercase first, then exact trimmed username for case-preserved legacy usernames
    const user =
      UserModel.verifyCredentials(normalizedUsername, password) ??
      UserModel.verifyCredentials(username.trim(), password);

    if (!user) {
      return { error: "Invalid username or password.", status: 401 };
    }

    if (expectedRole && user.role_name !== expectedRole) {
      return {
        error: `Account '@${user.username}' belongs to role '${user.role_name}', not '${expectedRole}'.`,
        status: 403,
      };
    }

    const session = SessionModel.create(user.id, remember);
    if (!session) {
      return {
        error:
          "This account is already signed in. Log out from the other session or wait for it to expire.",
        status: 409,
      };
    }

    return {
      user,
      session,
      redirectTo: getDefaultRouteForRole(user.role_name),
    };
  },

  register(input: {
    username: string;
    fullName: string;
    password: string;
  }):
    | { user: UserWithRole; session: CreatedSession; redirectTo: string }
    | { error: string; status: number } {
    const normalizedUsername = input.username.trim().toLowerCase();
    const fullName = input.fullName.trim();

    if (!normalizedUsername || !fullName) {
      return { error: "Username and full name are required.", status: 400 };
    }

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      return {
        error:
          "Username must be 3–32 characters using letters, numbers, dots (.), underscores (_), or hyphens (-).",
        status: 400,
      };
    }

    if (input.password.length < 6) {
      return {
        error: "Password must be at least 6 characters long.",
        status: 400,
      };
    }

    const existing =
      UserModel.findByUsername(normalizedUsername) ??
      UserModel.findByUsername(input.username.trim());
    if (existing) {
      return { error: `Username '@${normalizedUsername}' is already taken.`, status: 409 };
    }

    // Public self-registration is limited to the lowest-privilege role.
    // Elevated roles are provisioned by an administrator.
    const role = RoleModel.findByName("student");
    if (!role) {
      return { error: "Student role is not configured.", status: 500 };
    }

    const user = UserModel.create({
      username: normalizedUsername,
      fullName,
      password: input.password,
      roleId: role.id,
    });

    const session = SessionModel.create(user.id);
    if (!session) {
      return {
        error:
          "Your account was created, but another session is already active. Sign in after it expires.",
        status: 409,
      };
    }

    return {
      user,
      session,
      redirectTo: getDefaultRouteForRole(user.role_name),
    };
  },

  getSessionUser(token: string | undefined): UserWithRole | null {
    if (!token) return null;
    return SessionModel.findUserByToken(token);
  },

  logout(token: string | undefined): void {
    if (!token) return;
    SessionModel.deleteByToken(token);
  },
};
