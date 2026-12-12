# QCUMPS — AI & Developer Context

## Project Overview
- **Brand Name:** QCUMPS (*QCU Multi-Purpose System*)
- **Purpose:** Offline-only scheduling and campus management system with Role-Based Access Control (RBAC).
- **Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Node.js built-in `node:sqlite`.
- **Deployment Model:** **100% Offline-Only.** Do not introduce external cloud APIs, hosted databases, or runtime CDN dependencies. Prefer Node.js built-ins (`node:sqlite`, `node:crypto`, `node:fs`, `node:path`).

---

## Architecture (MVC)

This codebase follows a strict **Model-View-Controller (MVC)** separation on top of Next.js App Router:

| Layer | Directory | Responsibility |
| --- | --- | --- |
| **Database** | `lib/db.ts` | Singleton `DatabaseSync` (`node:sqlite`) connection to `data/qcumps.db`, schema initialization, WAL mode, foreign keys, and default seeding. |
| **Models** | `models/*.model.ts` | Pure SQLite queries and data types (`role.model.ts`, `user.model.ts`, `schedule.model.ts`). No HTTP or UI logic. |
| **Controllers** | `controllers/*.controller.ts` | Business logic, input validation, and RBAC permission enforcement (`auth.controller.ts`, `schedule.controller.ts`, `user.controller.ts`). |
| **Views & Routes** | `app/**` | Thin Next.js pages (`app/page.tsx`, `app/auth/page.tsx`, `app/settings/page.tsx`) and thin REST route handlers (`app/api/**/route.ts`) that delegate all logic to controllers. |

### Rules for Contributing / AI Agents
1. **Never query `getDb()` directly from `app/` pages or `app/api/` routes.** Always go through a **Controller**, which calls a **Model**.
2. **Enforce RBAC in Controllers** using `hasPermission(role, permission)` from `controllers/auth.controller.ts`.
3. **Keep it offline:** Never add external database drivers or cloud services. Use `node:sqlite` (`DatabaseSync`) and `node:crypto` (`scryptSync` + `timingSafeEqual`).
4. **TypeScript & `node:sqlite`:** Ambient types for `node:sqlite` live in `types/node-sqlite.d.ts` (since `@types/node` is `^20`). Update that file if you use additional `node:sqlite` APIs.
5. **Local DB files:** `data/qcumps.db` (and `-wal` / `-shm`) are gitignored and auto-created on first run.

---

## Database Schema (`data/qcumps.db`)

- `roles`: `id`, `name` (unique), `description`
- `users`: `id`, `username` (unique), `full_name`, `password_hash`, `role_id` (FK -> `roles.id`), `created_at`
- `schedules`: `id`, `title`, `description`, `room`, `start_time`, `end_time`, `created_by` (FK -> `users.id`), `created_at`

### Seeded Roles & Permissions
| Role | Description | Permissions |
| --- | --- | --- |
| `admin1` | Creates system data | `data:create`, `schedule:read`, `schedule:create`, `attendance:access` |
| `admin2` | Sets and configures system data | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `department` | Same privileges as `admin2` | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `staff` | Same privileges as `admin2` | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `student` | Attendance system only | `attendance:access` |

Default local account (seeded automatically when `users` is empty):
- **Username:** `admin1`
- **Password:** `admin123`

---

## Commands
- `npm run dev` — Start local development server (`http://localhost:3000`)
- `npx tsc --noEmit` — Type-check the project
- `npm run build` — Production build
- `npm run lint` — Run ESLint
