# The Cubicle Admin Portal

## Production authentication boundary

The member portal now uses Supabase SSR sessions and the shared OS database authorization functions. Admin authorization is read from the existing `public.admin_users` table through `get_my_admin_role()`; it does not use a portal-side `profiles.role` table. Member authorization is read through `get_member_portal_access()`.

The admin PIN is a second step after password authentication. In production it must be configured as a salted scrypt hash in the server-only `ADMIN_PANEL_PIN_HASH` variable. The browser receives only a user-bound, signed, HttpOnly PIN-verification cookie. Raw PINs are not stored, logged, placed in URLs, or shown in the UI.

Required server variables are documented in `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` (the allowlisted password-reset origin)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; used for the shared OS distributed rate-limit function)
- `ADMIN_PANEL_PIN_HASH` and `ADMIN_PANEL_COOKIE_SECRET` (server-only)

The hash must be generated privately using the `makeAdminPinHash` helper in `lib/server/admin-pin.ts`; never put the raw PIN in source control or a client-exposed variable. Production refuses admin PIN verification when the hash or cookie secret is missing.

The auth routes enforce server-side validation, generic credential errors, origin checks, no-store responses, separate login/PIN/reset rate-limit buckets, `429`/`Retry-After`, and the shared OS `consume_os_rate_limit` function when the service-role key is configured.

The admin area has a development demo service in `lib/admin-mock-service.ts` and TanStack Query hooks in `lib/admin-queries.ts`. Mock state is persisted in browser local storage under `cubicle-demo:admin-state` and mirrored to the shared member-demo keys so member and admin screens use compatible identifiers.

Demo mode is development-only. It is never enabled when `NODE_ENV=production`.

## Routes

- `/admin/dashboard` — workspace overview, KPIs, activity, and pending approvals
- `/admin/usage` — daily/monthly room usage and utilization
- `/admin/reviews` — Bad/Mid/Great review triage, approval, portal reopening, and access audit log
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

The portal does not create or replace the shared OS schema. Apply the canonical OS migrations that provide `admin_users`, `get_my_admin_role()`, `get_member_portal_access()`, the member review RPC, and `consume_os_rate_limit` before enabling production mode. Do not apply the old standalone portal migrations in this repository to the shared OS database; they target incompatible duplicate tables.

The admin screens outside the auth boundary still contain development mock data/hooks in this branch. They must be wired to the shared OS RPC/API layer before treating their operational actions as production-ready. The auth boundary itself is fail-closed when Supabase or its server-only controls are missing.
