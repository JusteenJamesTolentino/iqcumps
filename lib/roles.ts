import type { RoleName } from "@/models/role.model";

export interface RoleMeta {
  key: RoleName;
  label: string;
  short: string;
  description: string;
  demoUsername: string;
  demoPassword: string;
  accent: string;
  badge: string;
  dot: string;
}

export const ROLE_META: RoleMeta[] = [
  {
    key: "admin1",
    label: "Admin 1",
    short: "Creator",
    description: "Creates system data and foundational schedules.",
    demoUsername: "admin1",
    demoPassword: "admin123",
    accent: "from-amber-400 to-orange-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  {
    key: "admin2",
    label: "Admin 2",
    short: "Configurator",
    description: "Sets and configures system data and settings.",
    demoUsername: "admin2",
    demoPassword: "admin123",
    accent: "from-violet-400 to-purple-600",
    badge: "bg-violet-50 text-violet-700 ring-violet-200",
    dot: "bg-violet-500",
  },
  {
    key: "department",
    label: "Department",
    short: "Coordinator",
    description: "Same privileges as Admin 2 for departmental data.",
    demoUsername: "department",
    demoPassword: "admin123",
    accent: "from-sky-400 to-blue-600",
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
  },
  {
    key: "staff",
    label: "Staff",
    short: "Faculty",
    description: "Same privileges as Admin 2 for day-to-day operations.",
    demoUsername: "staff",
    demoPassword: "admin123",
    accent: "from-emerald-400 to-teal-600",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  {
    key: "student",
    label: "Student",
    short: "Attendance",
    description: "Can only access the attendance system.",
    demoUsername: "student",
    demoPassword: "admin123",
    accent: "from-rose-400 to-pink-600",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
];

export const ROLE_MAP: Record<RoleName, RoleMeta> = ROLE_META.reduce(
  (acc, meta) => {
    acc[meta.key] = meta;
    return acc;
  },
  {} as Record<RoleName, RoleMeta>
);
