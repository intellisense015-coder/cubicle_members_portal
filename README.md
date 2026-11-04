# The Cubicle Members Portal

Production-oriented MVP for The Cubicle, Gulberg 3, Lahore. The UI is a typed Next.js App Router application with a Supabase-ready data boundary and a local demo mode for review.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Without Supabase environment variables the app uses realistic in-memory demo data and the login page accepts any non-empty password. This is intentionally only a local review mode; production authentication and authorization are handled by Supabase Auth + RLS.

## Supabase setup

1. Create a Supabase project and copy the URL and anon key into `.env.local`.
2. Run `supabase/migrations/0001_cubicle_portal.sql` in the SQL editor or with the Supabase CLI.
3. Create the demo auth users in Authentication, then insert matching rows into `profiles` using `supabase/seed.sql`.
4. Create a private Storage bucket named `issue-attachments` and a bucket named `payment-proofs`; add authenticated upload policies scoped to the current user.
5. Replace the demo query functions in `lib/queries.ts` with Supabase reads/mutations as each backend endpoint is connected. The types, validation schemas, migrations, and RLS policies are already aligned for that transition.

## Roles and routes

Member routes include `/dashboard`, `/bookings`, `/my-bookings`, `/visitors`, `/issues`, `/invoices`, `/announcements`, `/working-hours`, and `/profile`. Admin routes are under `/admin/*`. In a production deployment, add middleware that validates the Supabase session and redirects based on `profiles.role`.

## Tests

```bash
npm run test:e2e
```

The Playwright suite is designed for the demo mode and covers the primary member and admin workflows.
"# cubicle_members_portal" 
