alter table public.invoices add column if not exists line_items jsonb not null default '[]'::jsonb;
alter table public.invoices add column if not exists payment_proof_url text;
alter table public.invoices add column if not exists payment_reference text;
alter table public.invoices add column if not exists paid_at timestamptz;

alter table public.invoices drop constraint if exists invoices_member_payment_status_check;
alter table public.invoices add constraint invoices_member_payment_status_check check (member_payment_status in ('paid', 'pending', 'pending_confirmation'));
