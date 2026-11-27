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
2. Apply the migrations in filename order. The complete current set is `0001`, `0002`, `0003`, `0004`, `0006`, `0007`, `0008`, and `0009` under `supabase/migrations/`. With the Supabase CLI, run `supabase db push`; in the SQL editor, paste and run the files in that same order.
3. Create the demo auth users in Authentication, then insert matching rows into `profiles` using `supabase/seed.sql`. Admin users must have `profiles.role = 'admin'`; members must have `profiles.role = 'member'` and an active membership.
4. Create a private Storage bucket named `issue-attachments` and a bucket named `payment-proofs`; add authenticated upload policies scoped to the current user.
5. The member RPC API is defined in `0008_member_portal_rpc_api.sql`. The admin-only listing, usage, moderation, visitor/issue/booking updates, announcement, and payment-verification functions are defined in `0009_admin_panel.sql`. The admin PIN remains an application-level gate; all database admin functions additionally require the authenticated profile role to be `admin`.
6. The current admin screens still use local demo storage through `lib/admin-mock-service.ts`. Applying these migrations prepares the secure database layer; switching the admin query hooks to the admin RPCs is a separate integration step.

## Roles and routes

Member routes include `/dashboard`, `/bookings`, `/my-bookings`, `/visitors`, `/issues`, `/invoices`, `/announcements`, and `/profile`. Admin routes are under `/admin/*`. In a production deployment, add middleware that validates the Supabase session and redirects based on `profiles.role`.

## Tests

```bash
npm run test:e2e
```

The Playwright suite is designed for the demo mode and covers the primary member and admin workflows.
"# cubicle_members_portal" 
