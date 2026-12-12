import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import {
  AuthController,
  getDefaultRouteForRole,
  hasPermission,
  type Permission,
} from "@/controllers/auth.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";
import type { UserWithRole } from "@/models/user.model";

export async function getOptionalSessionUser(): Promise<UserWithRole | null> {
  // node:sqlite is synchronous, and the session lookup compares timestamps, so
  // wait for the request before touching the database during prerendering.
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return AuthController.getSessionUser(token);
}

export async function requireSessionUser(
  requiredPermission?: Permission
): Promise<UserWithRole> {
  const user = await getOptionalSessionUser();
  if (!user) {
    redirect("/auth");
  }

  if (requiredPermission && !hasPermission(user.role_name, requiredPermission)) {
    redirect(`${getDefaultRouteForRole(user.role_name)}?denied=${encodeURIComponent(requiredPermission)}`);
  }

  return user;
}
