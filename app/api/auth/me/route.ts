import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthController, getPermissionsForRole } from "@/controllers/auth.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = AuthController.getSessionUser(token);

  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role_name,
      permissions: getPermissionsForRole(user.role_name),
    },
  });
}
