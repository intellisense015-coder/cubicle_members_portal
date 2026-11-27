-- Server-side member portal access control.
-- Members may submit one current-month review while locked, but all other
-- member data remains inaccessible until an admin explicitly reopens access.

begin;

alter table public.memberships
  add column if not exists portal_access_status text not null default 'open',
  add column if not exists locked_at timestamptz,
  add column if not exists locked_reason text,
  add column if not exists unlocked_at timestamptz,
  add column if not exists unlocked_by uuid references public.profiles(id) on delete set null;

alter table public.memberships
  drop constraint if exists memberships_portal_access_status_check;
alter table public.memberships
  add constraint memberships_portal_access_status_check
  check (portal_access_status in ('open', 'review_required', 'review_pending', 'suspended', 'deactivated'));

alter table public.member_reviews
  add column if not exists period_start date;

update public.member_reviews
set period_start = date_trunc('month', created_at at time zone 'Asia/Karachi')::date
where period_start is null;

alter table public.member_reviews
  alter column period_start set default date_trunc('month', now() at time zone 'Asia/Karachi')::date,
  alter column period_start set not null;

create index if not exists member_reviews_user_period_idx
  on public.member_reviews(user_id, period_start desc);

create or replace function public.member_portal_access_allowed()
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  membership_status text;
  access_status text;
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
begin
  if public.is_admin() then
    return true;
  end if;

  select m.status, m.portal_access_status
  into membership_status, access_status
  from public.memberships m
  where m.user_id = auth.uid()
  order by m.created_at desc
  limit 1;

  if membership_status is null or lower(coalesce(membership_status, '')) not in ('active', 'activated') then
    return false;
  end if;
  if access_status in ('suspended', 'deactivated', 'review_required', 'review_pending') then
    return false;
  end if;

  return exists (
    select 1
    from public.member_reviews r
    where r.user_id = auth.uid()
      and r.period_start = current_period
  );
end;
$$;

create or replace function public.get_member_portal_access()
returns table (
  access_status text,
  review_required boolean
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  membership_status text;
  stored_access_status text;
  has_review boolean;
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
begin
  select m.status, m.portal_access_status
  into membership_status, stored_access_status
  from public.memberships m
  where m.user_id = auth.uid()
  order by m.created_at desc
  limit 1;

  if membership_status is null then
    return;
  end if;

  has_review := exists (
    select 1 from public.member_reviews r
    where r.user_id = auth.uid() and r.period_start = current_period
  );

  access_status := case
    when lower(coalesce(membership_status, '')) not in ('active', 'activated') then 'suspended'
    when stored_access_status in ('suspended', 'deactivated') then 'suspended'
    when not has_review or stored_access_status in ('review_required', 'review_pending') then 'review_required'
    else 'active'
  end;
  review_required := access_status = 'review_required';
  return next;
end;
$$;

revoke all on function public.member_portal_access_allowed() from public, anon;
grant execute on function public.member_portal_access_allowed() to authenticated;
revoke all on function public.get_member_portal_access() from public, anon;
grant execute on function public.get_member_portal_access() to authenticated;

drop policy if exists "Members can submit their reviews" on public.member_reviews;
grant select on public.member_reviews to authenticated;
drop policy if exists "Members can read their reviews" on public.member_reviews;
create policy "Members can read their reviews"
  on public.member_reviews for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create or replace function public.submit_member_portal_review(
  p_rating integer,
  p_title text,
  p_body text,
  p_category text default 'Workspace experience'
)
returns public.member_reviews
language plpgsql
security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  current_period date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
  created_review public.member_reviews;
begin
  if actor is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5.' using errcode = '22023';
  end if;
  if p_title is null or char_length(trim(p_title)) < 3 or char_length(trim(p_title)) > 120 then
    raise exception 'Review title must be between 3 and 120 characters.' using errcode = '22023';
  end if;
  if p_body is null or char_length(trim(p_body)) < 10 or char_length(trim(p_body)) > 2000 then
    raise exception 'Review body must be between 10 and 2000 characters.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.memberships m
    where m.user_id = actor
      and lower(coalesce(m.status, '')) in ('active', 'activated')
  ) then
    raise exception 'This member account cannot submit a review.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || current_period::text, 0));
  if exists (select 1 from public.member_reviews where user_id = actor and period_start = current_period) then
    raise exception 'A review for this month has already been submitted.' using errcode = '23505';
  end if;

  insert into public.member_reviews (user_id, rating, title, body, category, period_start, status)
  values (actor, p_rating, trim(p_title), trim(p_body), coalesce(nullif(trim(p_category), ''), 'Workspace experience'), current_period, 'pending')
  returning * into created_review;

  update public.memberships
  set portal_access_status = 'review_pending',
      locked_at = coalesce(locked_at, now()),
      locked_reason = 'Monthly review submitted and awaiting admin approval.',
      updated_at = now()
  where user_id = actor;

  return created_review;
end;
$$;

revoke all on function public.submit_member_portal_review(integer, text, text, text) from public, anon;
grant execute on function public.submit_member_portal_review(integer, text, text, text) to authenticated;

create or replace function public.admin_unlock_member_portal(
  p_user_id uuid,
  p_review_id uuid,
  p_reason text default 'Monthly review approved.'
)
returns public.memberships
language plpgsql
security definer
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
  set status = 'published'
  where id = p_review_id and user_id = p_user_id;

  update public.memberships
  set portal_access_status = 'open',
      locked_at = null,
      locked_reason = null,
      unlocked_at = now(),
      unlocked_by = actor,
      updated_at = now()
  where user_id = p_user_id
  returning * into unlocked;
  if not found then
    raise exception 'Membership not found.' using errcode = 'P0002';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'member_portal.unlock', 'member', p_user_id, jsonb_build_object('review_id', p_review_id, 'reason', left(trim(coalesce(p_reason, 'Monthly review approved.')), 500)));
  return unlocked;
end;
$$;

revoke all on function public.admin_unlock_member_portal(uuid, uuid, text) from public, anon;
grant execute on function public.admin_unlock_member_portal(uuid, uuid, text) to authenticated;

create or replace function public.admin_set_member_portal_status(
  p_user_id uuid,
  p_status text,
  p_reason text default null
)
returns public.memberships
language plpgsql
security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  updated_membership public.memberships;
begin
  if actor is null or not public.is_admin() then
    raise exception 'Only admins can change member portal access.' using errcode = '42501';
  end if;
  if p_status not in ('open', 'review_required', 'suspended', 'deactivated') then
    raise exception 'Invalid portal access status.' using errcode = '22023';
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
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (actor, 'member_portal.status_change', 'member', p_user_id, jsonb_build_object('status', p_status, 'reason', p_reason));
  return updated_membership;
end;
$$;

revoke all on function public.admin_set_member_portal_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_member_portal_status(uuid, text, text) to authenticated;

-- Replace member read/write policies with access-gated versions. Admins retain
-- full access; a locked member can only use the review RPC and read their own
-- profile/membership/review records.
drop policy if exists bookings_read_own_or_admin on public.bookings;
drop policy if exists bookings_create_pending_for_self on public.bookings;
create policy bookings_read_own_or_admin on public.bookings for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));
create policy bookings_create_pending_for_self on public.bookings for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and public.member_portal_access_allowed());

drop policy if exists visitors_read_own_or_admin on public.visitors;
drop policy if exists visitors_create_for_self on public.visitors;
create policy visitors_read_own_or_admin on public.visitors for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));
create policy visitors_create_for_self on public.visitors for insert to authenticated
  with check (user_id = auth.uid() and public.member_portal_access_allowed());

drop policy if exists issues_read_own_or_admin on public.issues;
drop policy if exists issues_create_for_self on public.issues;
create policy issues_read_own_or_admin on public.issues for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));
create policy issues_create_for_self on public.issues for insert to authenticated
  with check (user_id = auth.uid() and status = 'open' and assigned_to is null and admin_note is null and public.member_portal_access_allowed());

drop policy if exists rooms_read_active_or_admin on public.rooms;
create policy rooms_read_active_or_admin on public.rooms for select to authenticated
  using (public.is_admin() or (is_active and public.member_portal_access_allowed()));

drop policy if exists announcements_read_published_or_admin on public.announcements;
create policy announcements_read_published_or_admin on public.announcements for select to authenticated
  using (public.is_admin() or (is_published and public.member_portal_access_allowed()));

drop policy if exists invoices_read_own_or_admin on public.invoices;
create policy invoices_read_own_or_admin on public.invoices for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));

drop policy if exists payments_read_own_invoice_or_admin on public.payments;
drop policy if exists payments_submit_pending_for_own_invoice on public.payments;
create policy payments_read_own_invoice_or_admin on public.payments for select to authenticated
  using (public.is_admin() or (public.member_portal_access_allowed() and exists (select 1 from public.invoices i where i.id = invoice_id and i.user_id = auth.uid())));
create policy payments_submit_pending_for_own_invoice on public.payments for insert to authenticated
  with check (public.member_portal_access_allowed() and status = 'pending' and reviewed_at is null and reviewed_by is null and exists (select 1 from public.invoices i where i.id = invoice_id and i.user_id = auth.uid()));

drop policy if exists schedules_read_own_or_admin on public.working_schedules;
create policy schedules_read_own_or_admin on public.working_schedules for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));

drop policy if exists notifications_read_own_or_admin on public.notifications;
drop policy if exists notifications_mark_read on public.notifications;
create policy notifications_read_own_or_admin on public.notifications for select to authenticated
  using (public.is_admin() or (user_id = auth.uid() and public.member_portal_access_allowed()));
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = auth.uid() and public.member_portal_access_allowed())
  with check (user_id = auth.uid() and public.member_portal_access_allowed());

commit;
