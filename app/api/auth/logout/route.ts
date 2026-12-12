import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthController } from "@/controllers/auth.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  AuthController.logout(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 0,
  });

  return response;
}
