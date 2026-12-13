import { NextResponse } from "next/server";
import { AuthController } from "@/controllers/auth.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";
import type { RoleName } from "@/models/role.model";

const VALID_ROLES: RoleName[] = [
  "admin1",
  "admin2",
  "department",
  "staff",
  "student",
  "developer",
];

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  const username = String(body.username ?? "");
  const password = String(body.password ?? "");
  const expectedRole = VALID_ROLES.includes(body.role as RoleName)
    ? (body.role as RoleName)
    : undefined;

  const result = AuthController.login(
    username,
    password,
    expectedRole,
    body.remember !== false
  );

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const response = NextResponse.json(
    {
      user: {
        id: result.user.id,
        username: result.user.username,
        fullName: result.user.full_name,
        role: result.user.role_name,
      },
      redirectTo: result.redirectTo,
    },
    { status: 200 }
  );

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: result.session.token,
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    ...(result.session.remembered ? { expires: result.session.expiresAt } : {}),
  });

  return response;
}
