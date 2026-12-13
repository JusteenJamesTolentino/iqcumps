<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# QCUMPS Project Guidance

## Architecture and data access

- Keep database reads and writes in `models/*.model.ts`; put validation and authorization in `controllers/*.controller.ts`. Pages and API route handlers should call controllers rather than query SQLite directly.
- The app uses the local `data/qcumps.db` SQLite database. Preserve its offline-first design and do not add cloud services or runtime CDN dependencies.
- Public registration must create student accounts only. Never expose elevated roles through registration or seed a default developer account.

## Roles and permissions

- `models/role.model.ts` defines the `RoleName` union. When adding a role, update role seeding and retention in `lib/db.ts`, permissions in `controllers/auth.controller.ts`, login role validation in `app/api/auth/login/route.ts`, and display metadata in `lib/roles.ts`.
- `developer` receives every permission in `lib/permissions.ts`. This grants all currently implemented capabilities; it does not create user/role management features that do not exist.
- The settings page is informational, not a user or role editor. Elevated accounts must be provisioned administratively.
- Enforce permissions on the server in controllers and protected routes. Do not rely on hidden navigation links or client-supplied role/user IDs.

## Authentication and sessions

- A user may have only one active session. `SessionModel.create` must check and insert within one SQLite transaction, delete expired rows, and let login return `409` when another active session exists.
- Registration and login issue the HTTP-only `qcumps_session` cookie; logout deletes the matching server-side session. Preserve the 12-hour default and 7-day remembered-session expiry.

## Validation

- Run `npm run lint` and `npx tsc --noEmit` for code changes. There is no separate test script currently defined.
