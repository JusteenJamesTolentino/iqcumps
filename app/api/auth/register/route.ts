import { NextResponse } from "next/server";
import { AuthController } from "@/controllers/auth.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  const result = AuthController.register({
    username: String(body.username ?? ""),
    fullName: String(body.fullName ?? ""),
    password: String(body.password ?? ""),
  });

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
    { status: 201 }
  );

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: result.session.token,
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    expires: result.session.expiresAt,
  });

  return response;
}
