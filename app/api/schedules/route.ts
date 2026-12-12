import { NextResponse } from "next/server";
import { ScheduleController } from "@/controllers/schedule.controller";

export async function GET() {
  const schedules = ScheduleController.listSchedules();
  return NextResponse.json({ schedules });
}

export async function POST(request: Request) {
  const body = await request.json();
  const result = ScheduleController.createSchedule({
    title: String(body.title ?? ""),
    description: body.description ? String(body.description) : "",
    room: String(body.room ?? ""),
    startTime: String(body.startTime ?? ""),
    endTime: String(body.endTime ?? ""),
    actorUserId: Number(body.actorUserId ?? 1),
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ schedule: result.schedule }, { status: 201 });
}
