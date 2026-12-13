# QCUMPS Scheduling System

QCUMPS is an offline-first scheduling and attendance app built with Next.js App Router, React, TypeScript, and a local SQLite database. This guide describes the current implementation and how its files fit together.

## Requirements

- **Node.js 22.13 or newer**, which provides the built-in `node:sqlite` API used by this project. Installing Node.js also installs `npm`.
- **A modern web browser** to use the application.
- **Visual Studio Code (recommended)** for editing the project. VS Code is not required to run it; another editor can be used. Install it from [code.visualstudio.com](https://code.visualstudio.com/).
- **Git (only if cloning)**. Git is not needed if you download the repository as a ZIP.
- **Internet access during setup** to clone/download the source and install npm dependencies. The app stores its data in local SQLite.

## Get the source code

### Clone with Git

Make sure Git is installed, then run:

```bash
git clone https://github.com/JusteenJamesTolentino/iqcumps.git
cd iqcumps
```

If GitHub reports that you do not have access, sign in with an account that has permission to view the repository.

### Download as a ZIP

On the repository's GitHub page, select **Code** → **Download ZIP**, then extract the archive. Open a terminal in the extracted project folder before following the setup steps below.

## Getting started

Open the project folder in VS Code (for example, run `code .` from the project directory, or use **File** → **Open Folder**). In the VS Code terminal, install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js (usually `http://localhost:3000`). The database is created at `data/qcumps.db` the first time the server accesses it. It is local to this app instance; it is not a shared or remote database.

To open the development server from another device on the same LAN, use the host computer's private IP address, such as `http://192.168.1.25:3000`. The development configuration automatically allows private IPv4 addresses assigned to the host's network interfaces for Next.js dev-only origin checks. Restart the dev server after a network or IP change. This does not enable broad CORS access for the API.

Other project commands:

```bash
npm run lint
npm run build
npm start
```

`npm start` serves a production build, so run `npm run build` first.

## Project structure

```text
scheduling-system/
├── app/
│   ├── (app)/                     # Signed-in application pages (route group)
│   │   ├── attendance/
│   │   │   ├── attendance-board.tsx
│   │   │   └── page.tsx           # /attendance
│   │   ├── settings/page.tsx      # /settings
│   │   ├── layout.tsx             # Shared app shell and navigation
│   │   ├── logout-button.tsx
│   │   ├── navbar-skeleton.tsx
│   │   ├── navbar.tsx
│   │   └── page.tsx               # /
│   ├── api/                       # HTTP route handlers
│   │   ├── attendance/route.ts
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── me/route.ts
│   │   │   └── register/route.ts
│   │   ├── roles/route.ts
│   │   └── schedules/route.ts
│   ├── auth/
│   │   ├── auth-form.tsx          # Interactive sign-in/register form
│   │   └── page.tsx               # /auth
│   ├── globals.css
│   ├── layout.tsx                 # Root HTML layout, fonts, metadata
│   └── favicon.ico
├── controllers/                   # Request/business rules and permissions
│   ├── attendance.controller.ts
│   ├── auth.controller.ts
│   ├── schedule.controller.ts
│   └── user.controller.ts
├── data/                          # Runtime SQLite database (git-ignored)
├── lib/
│   ├── db.ts                      # SQLite connection, schema and seed data
│   ├── permissions.ts             # Permission labels and complete list
│   ├── roles.ts                   # Role display metadata
│   └── session.ts                 # Read and require the current user
├── models/                        # Database queries and domain types
│   ├── attendance.model.ts
│   ├── role.model.ts
│   ├── schedule.model.ts
│   ├── session.model.ts
│   └── user.model.ts
├── public/                        # Static assets served from the site root
├── types/
│   └── node-sqlite.d.ts
├── proxy.ts                       # Next.js request proxy for the auth screen
├── next.config.ts
├── package.json
├── tsconfig.json
└── eslint.config.mjs
```

The local database and its SQLite WAL files are excluded from Git. Do not commit `data/qcumps.db`; a fresh local database is initialized by the application.

## How the Next.js app is organized

This project uses the **App Router**. Files and folders under `app/` define routes:

- A `page.tsx` file renders a page. For example, `app/(app)/attendance/page.tsx` serves `/attendance`.
- A `layout.tsx` wraps the pages below it. `app/layout.tsx` is the root HTML layout; `app/(app)/layout.tsx` adds the signed-in site's navigation and content shell.
- Folders in parentheses, such as `(app)`, are **route groups**. They organize layouts and pages without adding a URL segment.
- A `route.ts` file defines an HTTP endpoint. For example, `app/api/attendance/route.ts` handles `/api/attendance`.
- Components are Server Components by default. Components that use browser state, event handlers, or browser APIs need `"use client"` at the top, as in `app/auth/auth-form.tsx` and `app/(app)/attendance/attendance-board.tsx`.
- `app/globals.css` is imported by the root layout and contains global styles.

Use the `@/` import alias for paths from the project root (configured in `tsconfig.json`), for example `@/models/user.model`.

Keep database access and Node.js APIs such as `node:sqlite` in server-side files. Client Components should receive serializable data from a Server Component or call an API route; do not import the models into client-side code.

## Request and data flow

The typical flow is:

```text
Browser
  ├── navigates to a page ──> Server Component (app/**/page.tsx)
  │                              ├── session/permission helpers (lib/session.ts)
  │                              └── controller ──> model ──> SQLite
  └── fetches an API ───────> Route Handler (app/api/**/route.ts)
                                 └── controller ──> model ──> SQLite
```

1. **Pages** render the application. Server Components can read the session and query server-side controllers directly. The dashboard and attendance page follow this pattern.
2. **Client Components** provide interactive behavior. The attendance board starts with server-provided data and sends attendance changes to `/api/attendance`.
3. **Route handlers** translate HTTP requests and responses. They should validate incoming data and call the relevant controller rather than embedding database queries in the route.
4. **Controllers** contain application rules, input checks, and role/permission checks. They call models to read or change data.
5. **Models** contain the SQL queries and database-facing types. `lib/db.ts` provides the shared SQLite connection.

For new protected actions, identify the signed-in user from the session cookie on the server and enforce permissions in the controller. Do not rely on hidden navigation links or client-supplied user IDs as authorization.

## Authentication and permissions

- Login and registration are handled by `/api/auth/login` and `/api/auth/register`. A successful response sets the `qcumps_session` HTTP-only cookie.
- Each account can have only one active session. A second login is rejected until the existing session is logged out or expires (12 hours without “Keep me signed in,” or 7 days with it).
- Session tokens are stored as SHA-256 hashes in the SQLite `sessions` table. Passwords are stored as salted `scrypt` hashes.
- `lib/session.ts` reads the cookie and provides `getOptionalSessionUser()` and `requireSessionUser()`. The latter redirects unauthenticated users to `/auth` and redirects users who lack a requested permission to their role's default page.
- `proxy.ts` redirects an already signed-in user away from `/auth`. It is not the authorization boundary; protected pages and controller actions must still check the session and permission.
- Public self-registration creates a **student** account only. Elevated roles are provisioned administratively.

The permission assignments are defined in `controllers/auth.controller.ts`:

| Role | Permissions |
| --- | --- |
| Admin 1 | `data:create`, `schedule:read`, `schedule:create` |
| Admin 2, Department, Staff | `data:set`, `schedule:read`, `schedule:delete`, `settings:manage`, `attendance:access` |
| Student | `attendance:access` |
| Developer | All permissions currently defined in `lib/permissions.ts` |

The Developer role is provisioned without a default demo account because it grants full access. It can use every currently implemented permission, but does not add user or role editing features. The settings page is informational; assign this role only to a trusted account through administrative database provisioning. When adding permissions, update `lib/permissions.ts` so the Developer role receives them.

`lib/roles.ts` contains role labels and visual metadata; `lib/permissions.ts` contains the permission labels used in the UI.

## Current pages and API routes

| URL | Purpose |
| --- | --- |
| `/` | Dashboard and role-aware summary |
| `/attendance` | View sessions and mark attendance |
| `/settings` | View account details, roles, and the permission matrix |
| `/auth` | Sign in or register |
| `/api/auth/login` | `POST` to sign in |
| `/api/auth/logout` | `POST` to sign out |
| `/api/auth/me` | `GET` the current session user |
| `/api/auth/register` | `POST` to register a student account |
| `/api/attendance` | `GET` the current user's attendance overview; `POST` an attendance mark |
| `/api/roles` | `GET` configured roles |
| `/api/schedules` | `GET` schedules; `POST` to create a schedule |

The settings page currently displays system and permission information; it is not a general-purpose user or role editor.

## SQLite data

`lib/db.ts` creates and initializes `data/qcumps.db`. Its schema includes `roles`, `users`, `sessions`, `schedules`, and `attendance`. Foreign keys are enabled and SQLite write-ahead logging (WAL) is used. It also seeds the built-in roles, local demo accounts, and sample schedules when appropriate.

The `data/` directory is local runtime state, not a database migration or synchronization system. If you change the schema, update initialization in `lib/db.ts` with care for existing local database files. Back up any database containing data you need to keep before replacing or modifying it.

## Demo accounts

On a fresh database, the following local demo accounts are seeded. These accounts are for local development and demonstration use only; change or remove the seed credentials before using the application in any real deployment.

| Role | Full name | Username | Password |
| --- | --- | --- | --- |
| Admin 1 | Alex Dizon | `admin1` | `admin123` |
| Admin 2 | Bea Salazar | `admin2` | `admin123` |
| Department | Cara Mendoza | `department` | `admin123` |
| Staff | Dino Villanueva | `staff` | `admin123` |
| Student | Ella Navarro | `student` | `admin123` |

## Adding a feature

1. Add a page under `app/` if the feature needs a new URL. Use a route group such as `(app)` when it should share that group's layout without adding a URL segment.
2. Add or update a model for database reads and writes, and put the business rules and authorization checks in a controller.
3. Add a `route.ts` under `app/api/` if the browser needs an HTTP endpoint. Export the appropriate method functions, such as `GET` or `POST`.
4. Keep interactive state in a Client Component (`"use client"`); pass initial data from a Server Component or fetch it from the API.
5. Add shared domain types near the model or controller that owns them. Keep server-only code out of client imports.
6. Run `npm run lint` and `npm run build`.

The project uses strict TypeScript and the `@/*` root alias. There is no separate test script currently defined in `package.json`.
