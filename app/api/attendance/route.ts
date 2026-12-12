import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthController } from "@/controllers/auth.controller";
import { AttendanceController } from "@/controllers/attendance.controller";
import { SESSION_COOKIE_NAME } from "@/models/session.model";

export async function GET() {
  const cookieStore = await cookies();
  const user = AuthController.getSessionUser(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const result = AttendanceController.getOverview(user.id);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.overview);
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const user = AuthController.getSessionUser(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const result = AttendanceController.mark(
    user.id,
    Number(body.scheduleId),
    String(body.status ?? "")
  );

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ record: result.record });
}
