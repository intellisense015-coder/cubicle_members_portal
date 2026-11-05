# The Cubicle Members Portal — implementation plan

## Delivery order

1. Scaffold a strict Next.js App Router + TypeScript + Tailwind application.
2. Add Supabase browser/server clients, typed domain models, SQL migration, RLS policies, and seed data.
3. Build the shared portal shell, responsive sidebar/drawer, cards, tables, dialogs, forms, status badges, and toast feedback.
4. Add member routes for dashboard, bookings, visitors, issues, invoices, announcements, working hours, and profile.
5. Add admin routes for operational dashboards and workflows.
6. Add Playwright tests and README setup/demo instructions.

## Folder structure

```text
app/
  (auth)/login/page.tsx
  (portal)/dashboard/page.tsx
  (portal)/bookings/page.tsx
  (portal)/my-bookings/page.tsx
  (portal)/visitors/page.tsx
  (portal)/issues/page.tsx
  (portal)/invoices/page.tsx
  (portal)/announcements/page.tsx
  (portal)/working-hours/page.tsx
  (portal)/profile/page.tsx
  admin/*/page.tsx
  api/*/route.ts
components/
  layout/  ui/  bookings/  visitors/  issues/  invoices/  announcements/
lib/
  supabase/  queries/  validations.ts  demo-data.ts  types.ts  utils.ts
supabase/
  migrations/  seed.sql
tests/
  portal.spec.ts
```

## Scope decisions

- Supabase is the production data/auth boundary. Missing env vars enable a clearly marked local demo mode so the UI and workflows remain usable for review.
- All dashboard counts are derived from query results, not fixed presentation numbers.
- The existing HTML and screenshot guide information hierarchy and visual language only; no static implementation is copied.
