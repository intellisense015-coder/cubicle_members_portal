-- Admin panel database layer.
-- Apply after 0008_member_portal_rpc_api.sql.
-- The admin PIN is an application authentication concern; these functions
-- still require a Supabase session whose profile role is admin.

begin;

alter table public.rooms
  add column if not exists type text not null default 'Meeting room',
  add column if not exists amenities text[] not null default '{}',
  add column if not exists image_url text,
  add column if not exists rules jsonb not null default '{}'::jsonb;

alter table public.bookings
  add column if not exists admin_note text,
  add column if not exists rejection_reason text;

alter table public.visitors
  add column if not exists checked_in_at timestamptz,
  add column if not exists checked_out_at timestamptz;

alter table public.member_reviews
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists admin_note text;

create table if not exists public.issue_updates (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  status public.issue_status not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.issue_updates enable row level security;
revoke all on table public.issue_updates from anon, authenticated;
drop policy if exists issue_updates_admin_read on public.issue_updates;
create policy issue_updates_admin_read on public.issue_updates
  for select to authenticated using (public.is_admin());

create index if not exists issue_updates_issue_created_idx
  on public.issue_updates(issue_id, created_at desc);
create index if not exists bookings_room_status_start_idx
  on public.bookings(room_id, status, start_at);
create index if not exists member_reviews_rating_idx
  on public.member_reviews(rating, created_at desc);

create or replace function public.admin_list_members()
returns table (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  company_name text,
  avatar_url text,
  role public.user_role,
  office_label text,
  plan_name text,
  membership_status text,
  portal_access_status text,
  starts_on date,
  ends_on date
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view the member directory.' using errcode = '42501';
  end if;
  return query
  select p.id, p.full_name, p.email, p.phone, p.company_name, p.avatar_url,
         p.role, coalesce(m.office_label, p.office_label), m.plan_name,
         m.status, m.portal_access_status, m.starts_on, m.ends_on
  from public.profiles p
  left join lateral (
    select m1.* from public.memberships m1
    where m1.user_id = p.id
    order by m1.created_at desc
    limit 1
  ) m on true
  where p.role = 'member'
  order by p.full_name;
end;
$$;

create or replace function public.admin_list_reviews(p_limit integer default 100)
returns table (
  id uuid,
  user_id uuid,
  member_name text,
  member_email text,
  rating integer,
  title text,
  body text,
  category text,
  status text,
  period_start date,
  created_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid,
  admin_note text
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view reviews.' using errcode = '42501';
  end if;
  return query
  select r.id, r.user_id, p.full_name, p.email, r.rating, r.title, r.body,
         r.category, r.status, r.period_start, r.created_at, r.reviewed_at,
         r.reviewed_by, r.admin_note
  from public.member_reviews r
  join public.profiles p on p.id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_list_visitors(p_limit integer default 100)
returns setof public.visitors
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view visitors.' using errcode = '42501';
  end if;
  return query
  select v.* from public.visitors v
  order by v.visit_date desc, v.arrival_time desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_list_issues(p_limit integer default 100)
returns setof public.issues
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view issues.' using errcode = '42501';
  end if;
  return query
  select i.* from public.issues i
  order by i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_list_bookings(p_limit integer default 100)
returns setof public.bookings
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view bookings.' using errcode = '42501';
  end if;
  return query
  select b.* from public.bookings b
  order by b.start_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_list_announcements(p_limit integer default 100)
returns setof public.announcements
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view announcements.' using errcode = '42501';
  end if;
  return query
  select a.* from public.announcements a
  order by a.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_list_unpaid_invoices(p_limit integer default 100)
returns setof public.invoices
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view invoices.' using errcode = '42501';
  end if;
  return query
  select i.* from public.invoices i
  where i.status in ('issued', 'pending_verification', 'overdue')
  order by i.due_date asc, i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.admin_room_usage_daily(
  p_start_date date default current_date - 6,
  p_end_date date default current_date
)
returns table (
  usage_date date,
  room_id uuid,
  room_name text,
  booking_count bigint,
  booked_minutes bigint
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view room usage.' using errcode = '42501';
  end if;
  return query
  select b.start_at::date,
         r.id,
         r.name,
         count(*)::bigint,
         coalesce(sum(extract(epoch from (b.end_at - b.start_at)) / 60), 0)::bigint
  from public.bookings b
  join public.rooms r on r.id = b.room_id
  where b.status in ('pending', 'confirmed', 'completed')
    and b.start_at::date between p_start_date and p_end_date
  group by b.start_at::date, r.id, r.name
  order by b.start_at::date, r.name;
end;
$$;

create or replace function public.admin_room_usage_monthly(p_month date default date_trunc('month', current_date)::date)
returns table (
  usage_month date,
  room_id uuid,
  room_name text,
  booking_count bigint,
  booked_minutes bigint
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only admins can view room usage.' using errcode = '42501';
  end if;
  return query
  select date_trunc('month', b.start_at)::date,
         r.id,
         r.name,
         count(*)::bigint,
         coalesce(sum(extract(epoch from (b.end_at - b.start_at)) / 60), 0)::bigint
  from public.bookings b
  join public.rooms r on r.id = b.room_id
  where b.status in ('pending', 'confirmed', 'completed')
    and b.start_at::date >= p_month
    and b.start_at::date < (p_month + interval '1 month')::date
  group by date_trunc('month', b.start_at)::date, r.id, r.name
  order by r.name;
end;
$$;

create or replace function public.admin_review_member_review(
  p_review_id uuid,
  p_status text,
  p_admin_note text default null
)
returns public.member_reviews
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_review public.member_reviews;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can review member submissions.' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'published') then
    raise exception 'Invalid review status.' using errcode = '22023';
  end if;
  update public.member_reviews
  set status = p_status,
      admin_note = nullif(trim(p_admin_note), ''),
      reviewed_at = case when p_status = 'published' then now() else reviewed_at end,
      reviewed_by = case when p_status = 'published' then actor else reviewed_by end
  where id = p_review_id
  returning * into updated_review;
  if not found then raise exception 'Review not found.' using errcode = 'P0002'; end if;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'review.moderate', 'member_review', p_review_id, jsonb_build_object('status', p_status));
  return updated_review;
end;
$$;

create or replace function public.admin_unlock_member_portal(
  p_user_id uuid,
  p_review_id uuid,
  p_reason text default 'Monthly review approved.'
)
returns public.memberships
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
  unlocked public.memberships;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can reopen member portal access.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.member_reviews r
    where r.id = p_review_id and r.user_id = p_user_id and r.period_start = current_period
  ) then
    raise exception 'A current-month review is required before access can be reopened.' using errcode = '22023';
  end if;

  update public.member_reviews
  set status = 'published', reviewed_at = now(), reviewed_by = actor,
      admin_note = nullif(trim(p_reason), '')
  where id = p_review_id and user_id = p_user_id;

  update public.memberships
  set portal_access_status = 'open', locked_at = null, locked_reason = null,
      unlocked_at = now(), unlocked_by = actor, updated_at = now()
  where user_id = p_user_id
  returning * into unlocked;
  if not found then raise exception 'Membership not found.' using errcode = 'P0002'; end if;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'member_portal.unlock', 'member', p_user_id,
          jsonb_build_object('review_id', p_review_id, 'reason', left(trim(coalesce(p_reason, 'Monthly review approved.')), 500)));
  return unlocked;
end;
$$;

create or replace function public.admin_set_member_portal_status(
  p_user_id uuid,
  p_status text,
  p_reason text default null
)
returns public.memberships
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
  updated_membership public.memberships;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can change member portal access.' using errcode = '42501';
  end if;
  if p_status not in ('open', 'review_required', 'suspended', 'deactivated') then
    raise exception 'Invalid portal access status.' using errcode = '22023';
  end if;
  if p_status = 'open' and not exists (
    select 1 from public.member_reviews r
    where r.user_id = p_user_id and r.period_start = current_period
  ) then
    raise exception 'A current-month review is required before access can be reopened.' using errcode = '22023';
  end if;

  update public.memberships
  set portal_access_status = p_status,
      locked_at = case when p_status = 'open' then null else coalesce(locked_at, now()) end,
      locked_reason = case when p_status = 'open' then null else left(trim(coalesce(p_reason, 'Access changed by admin.')), 500) end,
      unlocked_at = case when p_status = 'open' then now() else unlocked_at end,
      unlocked_by = case when p_status = 'open' then actor else unlocked_by end,
      updated_at = now()
  where user_id = p_user_id
  returning * into updated_membership;
  if not found then raise exception 'Membership not found.' using errcode = 'P0002'; end if;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'member_portal.status_change', 'member', p_user_id,
          jsonb_build_object('status', p_status, 'reason', p_reason));
  return updated_membership;
end;
$$;

create or replace function public.admin_set_member_account_status(
  p_user_id uuid,
  p_status text,
  p_reason text default null
)
returns public.memberships
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
  updated_membership public.memberships;
  next_access_status text;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can change member account status.' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended', 'deactivated') then
    raise exception 'Invalid member account status.' using errcode = '22023';
  end if;

  if p_status = 'active' and exists (
    select 1 from public.member_reviews r
    where r.user_id = p_user_id and r.period_start = current_period
  ) then
    next_access_status := 'open';
  elsif p_status = 'active' then
    next_access_status := 'review_required';
  else
    next_access_status := p_status;
  end if;

  update public.memberships
  set status = p_status,
      portal_access_status = next_access_status,
      locked_at = case when next_access_status = 'open' then null else coalesce(locked_at, now()) end,
      locked_reason = case when next_access_status = 'open' then null else left(trim(coalesce(p_reason, 'Account status changed by admin.')), 500) end,
      updated_at = now()
  where user_id = p_user_id
  returning * into updated_membership;
  if not found then raise exception 'Membership not found.' using errcode = 'P0002'; end if;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'member.account_status_change', 'member', p_user_id,
          jsonb_build_object('status', p_status, 'portal_access_status', next_access_status, 'reason', p_reason));
  return updated_membership;
end;
$$;

create or replace function public.admin_update_issue(
  p_issue_id uuid,
  p_status public.issue_status,
  p_admin_note text default null,
  p_assigned_to uuid default null
)
returns public.issues
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_issue public.issues;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can update issues.' using errcode = '42501';
  end if;
  update public.issues
  set status = p_status, admin_note = coalesce(nullif(trim(p_admin_note), ''), admin_note),
      assigned_to = p_assigned_to, updated_at = now()
  where id = p_issue_id
  returning * into updated_issue;
  if not found then raise exception 'Issue not found.' using errcode = 'P0002'; end if;
  insert into public.issue_updates(issue_id, status, note, created_by)
  values (p_issue_id, p_status, nullif(trim(p_admin_note), ''), actor);
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'issue.update', 'issue', p_issue_id, jsonb_build_object('status', p_status));
  return updated_issue;
end;
$$;

create or replace function public.admin_update_visitor(p_visitor_id uuid, p_status public.visitor_status)
returns public.visitors
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_visitor public.visitors;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can update visitors.' using errcode = '42501';
  end if;
  update public.visitors
  set status = p_status,
      checked_in_at = case when p_status = 'checked_in' then coalesce(checked_in_at, now()) else checked_in_at end,
      checked_out_at = case when p_status = 'checked_out' then coalesce(checked_out_at, now()) else checked_out_at end,
      updated_at = now()
  where id = p_visitor_id
  returning * into updated_visitor;
  if not found then raise exception 'Visitor not found.' using errcode = 'P0002'; end if;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'visitor.status_change', 'visitor', p_visitor_id, jsonb_build_object('status', p_status));
  return updated_visitor;
end;
$$;

create or replace function public.admin_update_booking(
  p_booking_id uuid,
  p_status public.booking_status,
  p_admin_note text default null
)
returns public.bookings
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_booking public.bookings;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can update bookings.' using errcode = '42501';
  end if;
  update public.bookings
  set status = p_status,
      admin_note = nullif(trim(p_admin_note), ''),
      rejection_reason = case when p_status = 'rejected' then nullif(trim(p_admin_note), '') else rejection_reason end,
      updated_at = now()
  where id = p_booking_id
  returning * into updated_booking;
  if not found then raise exception 'Booking not found.' using errcode = 'P0002'; end if;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'booking.status_change', 'booking', p_booking_id, jsonb_build_object('status', p_status));
  return updated_booking;
end;
$$;

create or replace function public.admin_create_announcement(
  p_title text,
  p_body text,
  p_category text,
  p_is_published boolean default false,
  p_is_pinned boolean default false,
  p_expires_at date default null
)
returns public.announcements
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  created_announcement public.announcements;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can create announcements.' using errcode = '42501';
  end if;
  if nullif(trim(p_title), '') is null or nullif(trim(p_body), '') is null then
    raise exception 'Announcement title and body are required.' using errcode = '22023';
  end if;
  insert into public.announcements(title, body, category, is_published, is_pinned, published_at, expires_at, created_by)
  values (trim(p_title), trim(p_body), coalesce(nullif(trim(p_category), ''), 'general'), p_is_published, p_is_pinned, case when p_is_published then now() else null end, p_expires_at, actor)
  returning * into created_announcement;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'announcement.create', 'announcement', created_announcement.id, jsonb_build_object('published', p_is_published));
  return created_announcement;
end;
$$;

create or replace function public.admin_update_announcement(
  p_announcement_id uuid,
  p_title text default null,
  p_body text default null,
  p_category text default null,
  p_is_published boolean default null,
  p_is_pinned boolean default null,
  p_expires_at date default null
)
returns public.announcements
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_announcement public.announcements;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can update announcements.' using errcode = '42501';
  end if;
  update public.announcements
  set title = coalesce(nullif(trim(p_title), ''), title),
      body = coalesce(nullif(trim(p_body), ''), body),
      category = coalesce(nullif(trim(p_category), ''), category),
      is_published = coalesce(p_is_published, is_published),
      is_pinned = coalesce(p_is_pinned, is_pinned),
      expires_at = p_expires_at,
      published_at = case when coalesce(p_is_published, is_published) and published_at is null then now() else published_at end,
      updated_at = now()
  where id = p_announcement_id
  returning * into updated_announcement;
  if not found then raise exception 'Announcement not found.' using errcode = 'P0002'; end if;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'announcement.update', 'announcement', p_announcement_id, '{}'::jsonb);
  return updated_announcement;
end;
$$;

create or replace function public.admin_verify_invoice_payment(
  p_invoice_id uuid,
  p_payment_method text,
  p_payment_reference text default null
)
returns public.invoices
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_invoice public.invoices;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can verify payments.' using errcode = '42501';
  end if;
  update public.invoices
  set status = 'paid', member_payment_status = 'paid', paid_at = now(),
      payment_reference = nullif(trim(p_payment_reference), ''), updated_at = now()
  where id = p_invoice_id
  returning * into updated_invoice;
  if not found then raise exception 'Invoice not found.' using errcode = 'P0002'; end if;
  insert into public.payments(invoice_id, status, reviewed_at, reviewed_by, admin_note)
  values (p_invoice_id, 'confirmed', now(), actor, nullif(trim(p_payment_method), ''));
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'invoice.payment_verified', 'invoice', p_invoice_id, jsonb_build_object('payment_method', p_payment_method));
  return updated_invoice;
end;
$$;

revoke all on function public.admin_list_members() from public, anon;
revoke all on function public.admin_list_reviews(integer) from public, anon;
revoke all on function public.admin_list_visitors(integer) from public, anon;
revoke all on function public.admin_list_issues(integer) from public, anon;
revoke all on function public.admin_list_bookings(integer) from public, anon;
revoke all on function public.admin_list_announcements(integer) from public, anon;
revoke all on function public.admin_list_unpaid_invoices(integer) from public, anon;
revoke all on function public.admin_room_usage_daily(date, date) from public, anon;
revoke all on function public.admin_room_usage_monthly(date) from public, anon;
revoke all on function public.admin_review_member_review(uuid, text, text) from public, anon;
revoke all on function public.admin_unlock_member_portal(uuid, uuid, text) from public, anon;
revoke all on function public.admin_set_member_portal_status(uuid, text, text) from public, anon;
revoke all on function public.admin_set_member_account_status(uuid, text, text) from public, anon;
revoke all on function public.admin_update_issue(uuid, public.issue_status, text, uuid) from public, anon;
revoke all on function public.admin_update_visitor(uuid, public.visitor_status) from public, anon;
revoke all on function public.admin_update_booking(uuid, public.booking_status, text) from public, anon;
revoke all on function public.admin_create_announcement(text, text, text, boolean, boolean, date) from public, anon;
revoke all on function public.admin_update_announcement(uuid, text, text, text, boolean, boolean, date) from public, anon;
revoke all on function public.admin_verify_invoice_payment(uuid, text, text) from public, anon;

grant execute on function public.admin_list_members() to authenticated;
grant execute on function public.admin_list_reviews(integer) to authenticated;
grant execute on function public.admin_list_visitors(integer) to authenticated;
grant execute on function public.admin_list_issues(integer) to authenticated;
grant execute on function public.admin_list_bookings(integer) to authenticated;
grant execute on function public.admin_list_announcements(integer) to authenticated;
grant execute on function public.admin_list_unpaid_invoices(integer) to authenticated;
grant execute on function public.admin_room_usage_daily(date, date) to authenticated;
grant execute on function public.admin_room_usage_monthly(date) to authenticated;
grant execute on function public.admin_review_member_review(uuid, text, text) to authenticated;
grant execute on function public.admin_unlock_member_portal(uuid, uuid, text) to authenticated;
grant execute on function public.admin_set_member_portal_status(uuid, text, text) to authenticated;
grant execute on function public.admin_set_member_account_status(uuid, text, text) to authenticated;
grant execute on function public.admin_update_issue(uuid, public.issue_status, text, uuid) to authenticated;
grant execute on function public.admin_update_visitor(uuid, public.visitor_status) to authenticated;
grant execute on function public.admin_update_booking(uuid, public.booking_status, text) to authenticated;
grant execute on function public.admin_create_announcement(text, text, text, boolean, boolean, date) to authenticated;
grant execute on function public.admin_update_announcement(uuid, text, text, text, boolean, boolean, date) to authenticated;
grant execute on function public.admin_verify_invoice_payment(uuid, text, text) to authenticated;

commit;
