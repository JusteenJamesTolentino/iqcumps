import { hasPermission } from "@/controllers/auth.controller";
import { RoleModel, type Role } from "@/models/role.model";
import { UserModel, type UserWithRole } from "@/models/user.model";

export const UserController = {
  listRoles(): Role[] {
    return RoleModel.findAll();
  },

  listUsers(
    actorUserId: number
  ): { users: UserWithRole[] } | { error: string; status: number } {
    const actor = UserModel.findById(actorUserId);
    if (!actor) {
      return { error: "User not found.", status: 404 };
    }

    if (!hasPermission(actor.role_name, "data:set")) {
      return {
        error: `Role '${actor.role_name}' is not allowed to view all users.`,
        status: 403,
      };
    }

    return { users: UserModel.findAll() };
  },
};
