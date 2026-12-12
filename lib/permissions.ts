import type { Permission } from "@/controllers/auth.controller";

export const ALL_PERMISSIONS: Permission[] = [
  "data:create",
  "data:set",
  "schedule:read",
  "schedule:create",
  "schedule:delete",
  "settings:manage",
  "attendance:access",
];

export const PERMISSION_LABELS: Record<Permission, string> = {
  "data:create": "Create system data",
  "data:set": "Set & configure data",
  "schedule:read": "View schedules",
  "schedule:create": "Create schedules",
  "schedule:delete": "Delete schedules",
  "settings:manage": "Manage settings",
  "attendance:access": "Access attendance",
};
