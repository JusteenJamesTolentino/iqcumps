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
| **Database** | `lib/db.ts` | Singleton `DatabaseSync` (`node:sqlite`) connection to `data/qcumps.db`, schema versioning/migration, WAL mode, foreign keys, and demo seeding. |
| **Models** | `models/*.model.ts` | Pure SQLite queries and data types (`role`, `user`, `session`, `schedule`, `attendance`). No HTTP or UI logic. |
| **Controllers** | `controllers/*.controller.ts` | Business logic, input validation, and RBAC permission enforcement (`auth`, `schedule`, `user`, `attendance`). |
| **Session helpers** | `lib/session.ts` | Server-only `getOptionalSessionUser()` / `requireSessionUser()`; reads the httpOnly cookie and redirects when unauthenticated/unauthorized. |
| **Views & Routes** | `app/**` | Thin Next.js pages and thin REST route handlers (`app/api/**/route.ts`) that delegate all logic to controllers. |

### Rules for Contributing / AI Agents
1. **Never query `getDb()` directly from `app/` pages or `app/api/` routes.** Always go through a **Controller**, which calls a **Model**.
2. **Enforce RBAC in Controllers** using `hasPermission(role, permission)` from `controllers/auth.controller.ts`.
3. **Keep it offline:** Never add external database drivers or cloud services. Use `node:sqlite` (`DatabaseSync`) and `node:crypto` (`scryptSync` + `timingSafeEqual`).
4. **TypeScript & `node:sqlite`:** Ambient types for `node:sqlite` live in `types/node-sqlite.d.ts` (since `@types/node` is `^20`). Update that file when using additional `node:sqlite` APIs.
5. **Local DB files:** `data/qcumps.db` (and `-wal` / `-shm`) are gitignored and auto-created on first run.
6. **Synchronous SQLite + Cache Components:** Any component that reads the session must sit behind a `<Suspense>` boundary, and `lib/session.ts` calls `await connection()` before touching `node:sqlite`/`new Date()` so pages are not prerendered with stale data.
7. **Server → Client props:** `node:sqlite` returns null-prototype row objects. Copy rows with a plain-object mapping (see `toPlainRows` in `controllers/attendance.controller.ts`) before passing them into Client Components.
8. **Never expose elevated roles through public registration.** `AuthController.register` always creates a `student` account; elevated roles, including `developer`, are provisioned administratively. Never seed a default developer login.

---

## Authentication & RBAC

- **Username-based login** (`POST /api/auth/login`) with optional `role` assertion; a mismatch returns `403`.
- **Sessions** live in the SQLite `sessions` table; the browser holds a random token in the httpOnly `qcumps_session` cookie. Only a SHA-256 hash of the token is stored server-side.
- **Single active session per user:** session creation transactionally removes expired sessions and rejects a second active session with `409`. Sessions expire after 12 hours by default or 7 days when “Keep me signed in” is selected; logout deletes the current session.
- **Password hashing:** `scrypt` with a per-user random salt and `timingSafeEqual` comparison (`models/user.model.ts`).
- **Route protection:** `proxy.ts` redirects signed-in users away from `/auth`; `requireSessionUser(permission)` redirects unauthenticated users to `/auth` and unauthorized roles to their role home.
- **API protection:** protected route handlers resolve the session and controllers re-check permissions for defense in depth. Login, registration, and the read-only roles endpoint are public.
- **Developer role:** receives every permission currently listed in `lib/permissions.ts`. It has no default account and does not add user/role administration endpoints.

### Routes
| Route | Access |
| --- | --- |
| `/` | Any signed-in role (dashboard; schedules only when `schedule:read`) |
| `/attendance` | Roles with `attendance:access` (admin2, department, staff, student, developer) |
| `/settings` | Roles with `settings:manage` (admin2, department, staff, developer) |
| `/auth` | Guests only |
| `POST /api/auth/login` | Public |
| `POST /api/auth/register` | Public, creates `student` accounts only |
| `POST /api/auth/logout` | Signed-in users |
| `GET /api/auth/me` | Signed-in users |
| `GET/POST /api/attendance` | Roles with `attendance:access` |

---

## Database Schema (`data/qcumps.db`)

- `roles`: `id`, `name` (unique), `description`
- `users`: `id`, `username` (unique), `full_name`, `password_hash`, `role_id` (FK -> `roles.id`), `created_at`
- `sessions`: `token_hash` (PK), `user_id` (FK -> `users.id`), `expires_at`, `created_at`
- `schedules`: `id`, `title`, `description`, `room`, `start_time`, `end_time`, `created_by` (FK -> `users.id`), `created_at`
- `attendance`: `id`, `user_id`, `schedule_id`, `status` (`present`/`late`/`absent`), `marked_at`, unique `(user_id, schedule_id)`

### Seeded Roles & Permissions
| Role | Description | Permissions |
| --- | --- | --- |
| `admin1` | Creates system data | `data:create`, `schedule:read`, `schedule:create` |
| `admin2` | Sets and configures system data | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `department` | Same privileges as `admin2` | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `staff` | Same privileges as `admin2` | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| `student` | Attendance system only | `attendance:access` |
| `developer` | Full access to all existing system permissions; provisioned without a default account | All permissions in `lib/permissions.ts` |

### Demo Accounts (auto-seeded, password `admin123`)
| Username | Role |
| --- | --- |
| `admin1` | admin1 |
| `admin2` | admin2 |
| `department` | department |
| `staff` | staff |
| `student` | student |

No developer demo account is seeded. The settings page is informational and does not provide user or role editing.

---

## UI Notes
- Tailwind CSS v4 with brand tokens in `app/globals.css` (`--brand`, `--brand-strong`, `qc-*` animations).
- Auth screen: `app/auth/page.tsx` (brand panel and role pills sourced from `ROLE_META`) + `app/auth/auth-form.tsx` (client form: sign-in/register tabs, password toggle, inline validation).
- App shell: `app/(app)/layout.tsx` with a session-aware `navbar.tsx` inside `<Suspense>` and a client `logout-button.tsx`.
- Role display metadata (labels and colors) lives in `lib/roles.ts`; the permission list and labels live in `lib/permissions.ts`. Keep role types, database seeding/retention, login validation, permission assignments, and metadata synchronized when adding a role.

---

## Commands
- `npm run dev` — Start local development server (`http://localhost:3000`)
- `npx tsc --noEmit` — Type-check the project
- `npm run build` — Production build
- `npm run lint` — Run ESLint
