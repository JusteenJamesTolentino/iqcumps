import { NextResponse } from "next/server";
import { UserController } from "@/controllers/user.controller";

export async function GET() {
  const roles = UserController.listRoles();
  return NextResponse.json({ roles });
}
