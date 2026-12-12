import { hasPermission } from "@/controllers/auth.controller";
import { ScheduleModel, type Schedule } from "@/models/schedule.model";
import { UserModel } from "@/models/user.model";

export interface CreateScheduleRequest {
  title: string;
  description?: string;
  room: string;
  startTime: string;
  endTime: string;
  actorUserId: number;
}

export const ScheduleController = {
  listSchedules(): Schedule[] {
    return ScheduleModel.findAll();
  },

  createSchedule(
    input: CreateScheduleRequest
  ): { schedule: Schedule } | { error: string; status: number } {
    const actor = UserModel.findById(input.actorUserId);
    if (!actor) {
      return { error: "User not found.", status: 404 };
    }

    if (!hasPermission(actor.role_name, "schedule:create")) {
      return {
        error: `Role '${actor.role_name}' is not allowed to create schedules.`,
        status: 403,
      };
    }

    if (!input.title.trim() || !input.room.trim() || !input.startTime || !input.endTime) {
      return {
        error: "Title, room, startTime, and endTime are required.",
        status: 400,
      };
    }

    const schedule = ScheduleModel.create({
      title: input.title,
      description: input.description,
      room: input.room,
      startTime: input.startTime,
      endTime: input.endTime,
      createdBy: actor.id,
    });

    return { schedule };
  },

  deleteSchedule(
    scheduleId: number,
    actorUserId: number
  ): { deleted: boolean } | { error: string; status: number } {
    const actor = UserModel.findById(actorUserId);
    if (!actor) {
      return { error: "User not found.", status: 404 };
    }

    if (!hasPermission(actor.role_name, "schedule:delete")) {
      return {
        error: `Role '${actor.role_name}' is not allowed to delete schedules.`,
        status: 403,
      };
    }

    const deleted = ScheduleModel.delete(scheduleId);
    if (!deleted) {
      return { error: "Schedule not found.", status: 404 };
    }

    return { deleted: true };
  },
};
