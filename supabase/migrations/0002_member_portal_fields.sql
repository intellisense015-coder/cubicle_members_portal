alter table public.working_schedules add column if not exists effective_from date;
alter table public.visitors add column if not exists purpose text;
alter table public.visitors add column if not exists phone text;
alter table public.invoices add column if not exists member_payment_status text not null default 'pending' check (member_payment_status in ('paid', 'pending'));
alter table public.invoices add column if not exists member_marked_at timestamptz;
