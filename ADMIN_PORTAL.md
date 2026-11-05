# The Cubicle Admin Portal

The admin area is frontend-only at this stage. It uses a centralized mock service in `lib/admin-mock-service.ts` and TanStack Query hooks in `lib/admin-queries.ts`. Mock state is persisted in browser local storage under `cubicle-demo:admin-state` and mirrored to the shared member-demo keys so member and admin screens use compatible identifiers.

Demo mode is always used by `npm run dev`. In a production build, set `NEXT_PUBLIC_DEMO_MODE=false` only after the real Supabase backend and server authorization are available.

## Routes

- `/admin/dashboard` — workspace overview, KPIs, activity, and pending approvals
- `/admin/members` — searchable member list, add/edit, status changes, and member details
- `/admin/rooms` — room cards, add/edit, enable/disable, and booking rules-ready records
- `/admin/bookings` — booking filters, approval/rejection/cancellation, and detail drawer
- `/admin/schedules` — list and calendar views of member preferences
- `/admin/visitors` — upcoming/history visitor monitoring and check-in/out
- `/admin/issues` — issue history, status workflow, and member-facing updates
- `/admin/announcements` — create, publish/archive, pin, and view announcements
- `/admin/invoices` — assign invoices, filter billing history, and verify payments
- `/admin/notifications` — workflow notifications and read state
- `/admin/settings` — local-only workspace and admin preference controls

## Backend handoff

Every mock service function is an API-ready seam. Replace the body of the corresponding service function with a server request when the shared backend exists; keep the page components and query keys stable. Production authentication, permissions, conflict checking, payment verification, file validation, audit logging, and persistence must be enforced by the future backend and database rather than by these frontend demo controls.

The current mock authentication/session is development-only and must not be treated as production authorization.
