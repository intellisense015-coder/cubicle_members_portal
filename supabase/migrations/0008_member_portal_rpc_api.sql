-- Member portal RPC API.
-- Apply after 0007_member_portal_access_security.sql.
-- All member mutations go through these security-definer functions so that
-- ownership, monthly-review access, idempotency, and status transitions are
-- enforced by Postgres rather than by the browser.

begin;

alter table public.bookings
  add column if not exists notes text,
  add column if not exists client_request_id text;

alter table public.visitors
  add column if not exists client_request_id text;

alter table public.issues
  add column if not exists client_request_id text;

alter table public.announcements
  add column if not exists expires_at date;

create unique index if not exists bookings_user_client_request_idx
  on public.bookings(user_id, client_request_id)
  where client_request_id is not null;

create unique index if not exists visitors_user_client_request_idx
  on public.visitors(user_id, client_request_id)
  where client_request_id is not null;

create unique index if not exists issues_user_client_request_idx
  on public.issues(user_id, client_request_id)
  where client_request_id is not null;

create unique index if not exists notifications_user_announcement_idx
  on public.notifications(user_id, announcement_id)
  where announcement_id is not null;

create or replace function public.list_member_portal_bookable_workspaces()
returns table (
  workspace_id uuid,
  label text,
  workspace_type text,
  floor_id text,
  zone text,
  capacity integer,
  status text,
  operational_status text
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select r.id,
         r.name,
         'room'::text,
         r.floor,
         r.floor,
         r.capacity,
         case when r.is_active then 'available' else 'unavailable' end,
         case when r.is_active then 'ACTIVE' else 'INACTIVE' end
  from public.rooms r
  where r.is_active
  order by r.name;
end;
$$;

create or replace function public.list_member_portal_bookings(
  p_limit integer default 50,
  p_before timestamptz default null
)
returns setof public.bookings
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select b.*
  from public.bookings b
  where b.user_id = auth.uid()
    and (p_before is null or b.start_at < p_before)
  order by b.start_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

create or replace function public.list_member_portal_visitors(p_limit integer default 50)
returns setof public.visitors
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select v.*
  from public.visitors v
  where v.user_id = auth.uid()
  order by v.visit_date desc, v.arrival_time desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

create or replace function public.list_member_portal_service_requests(p_limit integer default 50)
returns table (
  id uuid,
  user_id uuid,
  title text,
  description text,
  category text,
  location text,
  priority text,
  status public.issue_status,
  image_url text,
  assigned_to uuid,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  client_request_id text,
  request_type text
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select i.id, i.user_id, i.title, i.description, i.category, i.location,
         i.priority, i.status, i.image_url, i.assigned_to, i.admin_note,
         i.created_at, i.updated_at, i.client_request_id, 'issue'::text
  from public.issues i
  where i.user_id = auth.uid()
  order by i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

create or replace function public.list_member_portal_announcements(p_limit integer default 50)
returns table (
  id uuid,
  title text,
  body text,
  category text,
  is_published boolean,
  is_pinned boolean,
  published_at timestamptz,
  expires_at date,
  created_at timestamptz,
  is_read boolean
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select a.id, a.title, a.body, a.category, a.is_published, a.is_pinned,
         a.published_at, a.expires_at, a.created_at,
         exists (
           select 1 from public.notifications n
           where n.user_id = auth.uid() and n.announcement_id = a.id and n.read_at is not null
         )
  from public.announcements a
  where a.is_published
    and (a.expires_at is null or a.expires_at >= current_date)
  order by a.is_pinned desc, coalesce(a.published_at, a.created_at) desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

create or replace function public.list_member_portal_invoices(
  p_limit integer default 50,
  p_before date default null
)
returns table (
  id uuid,
  invoice_number text,
  issue_date date,
  due_date date,
  amount numeric,
  status public.invoice_status,
  description text,
  billing_month text,
  line_items jsonb
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    return;
  end if;

  return query
  select i.id, i.invoice_number, i.issue_date, i.due_date, i.amount,
         i.status, i.description, i.billing_month, i.line_items
  from public.invoices i
  where i.user_id = auth.uid()
    and (p_before is null or i.issue_date < p_before)
  order by i.issue_date desc, i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

create or replace function public.mark_member_portal_announcement_read(p_announcement_id uuid)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  marked_id uuid;
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.announcements a
    where a.id = p_announcement_id and a.is_published
  ) then
    raise exception 'Announcement not found.' using errcode = 'P0002';
  end if;

  insert into public.notifications(user_id, announcement_id, read_at)
  values (auth.uid(), p_announcement_id, now())
  on conflict (user_id, announcement_id)
  where (announcement_id is not null)
  do update set read_at = excluded.read_at;

  select n.id into marked_id
  from public.notifications n
  where n.user_id = auth.uid() and n.announcement_id = p_announcement_id;
  return marked_id;
end;
$$;

create or replace function public.get_member_portal_profile()
returns table (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  company_name text,
  avatar_url text,
  office_label text,
  plan_name text,
  membership_status text,
  portal_access_status text
)
language plpgsql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
begin
  if auth.uid() is null then
    return;
  end if;

  return query
  select p.id, p.full_name, p.email, p.phone, p.company_name, p.avatar_url,
         coalesce(m.office_label, p.office_label), m.plan_name, m.status,
         m.portal_access_status
  from public.profiles p
  left join lateral (
    select m1.* from public.memberships m1
    where m1.user_id = p.id
    order by m1.created_at desc
    limit 1
  ) m on true
  where p.id = auth.uid();
end;
$$;

create or replace function public.request_member_portal_booking(
  p_client_request_id text,
  p_workspace_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_purpose text,
  p_notes text default null
)
returns public.bookings
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  existing_booking public.bookings;
  created_booking public.bookings;
begin
  if actor is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  if p_start_at is null or p_end_at is null or p_end_at <= p_start_at then
    raise exception 'Booking end time must be after the start time.' using errcode = '22023';
  end if;
  if nullif(trim(p_purpose), '') is null then
    raise exception 'Booking purpose is required.' using errcode = '22023';
  end if;

  if p_client_request_id is not null then
    select b.* into existing_booking
    from public.bookings b
    where b.user_id = actor and b.client_request_id = p_client_request_id;
    if found then return existing_booking; end if;
  end if;

  if not exists (select 1 from public.rooms r where r.id = p_workspace_id and r.is_active) then
    raise exception 'Workspace is not available.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.bookings b
    where b.room_id = p_workspace_id
      and b.status in ('pending', 'confirmed')
      and b.start_at < p_end_at
      and b.end_at > p_start_at
  ) then
    raise exception 'That workspace is already booked for this time.' using errcode = '23P01';
  end if;

  insert into public.bookings(user_id, room_id, start_at, end_at, purpose, notes, status, client_request_id)
  values (actor, p_workspace_id, p_start_at, p_end_at, trim(p_purpose), nullif(trim(p_notes), ''), 'pending', p_client_request_id)
  returning * into created_booking;
  return created_booking;
exception
  when unique_violation then
    select b.* into existing_booking from public.bookings b
    where b.user_id = actor and b.client_request_id = p_client_request_id;
    if found then return existing_booking; end if;
    raise;
end;
$$;

create or replace function public.cancel_member_portal_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  cancelled_booking public.bookings;
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  update public.bookings
  set status = 'cancelled', updated_at = now()
  where id = p_booking_id and user_id = auth.uid() and status in ('pending', 'confirmed')
  returning * into cancelled_booking;
  if not found then raise exception 'Booking not found or cannot be cancelled.' using errcode = 'P0002'; end if;
  return cancelled_booking;
end;
$$;

create or replace function public.create_member_portal_visitor(
  p_client_request_id text,
  p_visitor_name text,
  p_company text,
  p_visit_date date,
  p_arrival_time time,
  p_purpose text,
  p_phone text,
  p_notes text
)
returns public.visitors
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  existing_visitor public.visitors;
  created_visitor public.visitors;
begin
  if actor is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  if nullif(trim(p_visitor_name), '') is null or p_visit_date is null or p_arrival_time is null then
    raise exception 'Visitor name, date, and arrival time are required.' using errcode = '22023';
  end if;
  if p_client_request_id is not null then
    select v.* into existing_visitor from public.visitors v
    where v.user_id = actor and v.client_request_id = p_client_request_id;
    if found then return existing_visitor; end if;
  end if;

  insert into public.visitors(user_id, visitor_name, company, visit_date, arrival_time, purpose, phone, notes, status, client_request_id)
  values (actor, trim(p_visitor_name), nullif(trim(p_company), ''), p_visit_date, p_arrival_time, nullif(trim(p_purpose), ''), nullif(trim(p_phone), ''), nullif(trim(p_notes), ''), 'expected', p_client_request_id)
  returning * into created_visitor;
  return created_visitor;
exception
  when unique_violation then
    select v.* into existing_visitor from public.visitors v
    where v.user_id = actor and v.client_request_id = p_client_request_id;
    if found then return existing_visitor; end if;
    raise;
end;
$$;

create or replace function public.update_member_portal_visitor(
  p_visitor_id uuid,
  p_visitor_name text,
  p_company text,
  p_visit_date date,
  p_arrival_time time,
  p_purpose text,
  p_phone text,
  p_notes text
)
returns public.visitors
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  updated_visitor public.visitors;
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  update public.visitors
  set visitor_name = trim(p_visitor_name), company = nullif(trim(p_company), ''),
      visit_date = p_visit_date, arrival_time = p_arrival_time,
      purpose = nullif(trim(p_purpose), ''), phone = nullif(trim(p_phone), ''),
      notes = nullif(trim(p_notes), ''), updated_at = now()
  where id = p_visitor_id and user_id = auth.uid() and status = 'expected'
  returning * into updated_visitor;
  if not found then raise exception 'Visitor not found or cannot be edited.' using errcode = 'P0002'; end if;
  return updated_visitor;
end;
$$;

create or replace function public.cancel_member_portal_visitor(p_visitor_id uuid)
returns public.visitors
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  cancelled_visitor public.visitors;
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  update public.visitors
  set status = 'cancelled', updated_at = now()
  where id = p_visitor_id and user_id = auth.uid() and status = 'expected'
  returning * into cancelled_visitor;
  if not found then raise exception 'Visitor not found or cannot be cancelled.' using errcode = 'P0002'; end if;
  return cancelled_visitor;
end;
$$;

create or replace function public.create_member_portal_issue(
  p_client_request_id text,
  p_title text,
  p_description text,
  p_category text,
  p_location text,
  p_priority text,
  p_image_url text default null
)
returns public.issues
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  actor uuid := auth.uid();
  existing_issue public.issues;
  created_issue public.issues;
begin
  if actor is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  if nullif(trim(p_title), '') is null or nullif(trim(p_description), '') is null then
    raise exception 'Issue title and description are required.' using errcode = '22023';
  end if;
  if p_priority not in ('low', 'medium', 'high', 'urgent') then
    raise exception 'Invalid issue priority.' using errcode = '22023';
  end if;
  if p_client_request_id is not null then
    select i.* into existing_issue from public.issues i
    where i.user_id = actor and i.client_request_id = p_client_request_id;
    if found then return existing_issue; end if;
  end if;

  insert into public.issues(user_id, title, description, category, location, priority, status, image_url, client_request_id)
  values (actor, trim(p_title), trim(p_description), coalesce(nullif(trim(p_category), ''), 'General'), coalesce(nullif(trim(p_location), ''), 'Workspace'), p_priority, 'open', p_image_url, p_client_request_id)
  returning * into created_issue;
  return created_issue;
exception
  when unique_violation then
    select i.* into existing_issue from public.issues i
    where i.user_id = actor and i.client_request_id = p_client_request_id;
    if found then return existing_issue; end if;
    raise;
end;
$$;

create or replace function public.update_member_portal_issue(
  p_issue_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_location text,
  p_priority text,
  p_image_url text default null
)
returns public.issues
language plpgsql security definer
set search_path = public, pg_temp
set row_security = off
as $$
declare
  updated_issue public.issues;
begin
  if auth.uid() is null or not public.member_portal_access_allowed() then
    raise exception 'Portal access is locked.' using errcode = '42501';
  end if;
  if p_priority not in ('low', 'medium', 'high', 'urgent') then
    raise exception 'Invalid issue priority.' using errcode = '22023';
  end if;
  update public.issues
  set title = trim(p_title), description = trim(p_description),
      category = trim(p_category), location = trim(p_location),
      priority = p_priority, image_url = p_image_url, updated_at = now()
  where id = p_issue_id and user_id = auth.uid() and status not in ('resolved', 'closed')
  returning * into updated_issue;
  if not found then raise exception 'Issue not found or cannot be edited.' using errcode = 'P0002'; end if;
  return updated_issue;
end;
$$;

revoke all on function public.list_member_portal_bookable_workspaces() from public, anon;
revoke all on function public.list_member_portal_bookings(integer, timestamptz) from public, anon;
revoke all on function public.list_member_portal_visitors(integer) from public, anon;
revoke all on function public.list_member_portal_service_requests(integer) from public, anon;
revoke all on function public.list_member_portal_announcements(integer) from public, anon;
revoke all on function public.list_member_portal_invoices(integer, date) from public, anon;
revoke all on function public.mark_member_portal_announcement_read(uuid) from public, anon;
revoke all on function public.get_member_portal_profile() from public, anon;
revoke all on function public.request_member_portal_booking(text, uuid, timestamptz, timestamptz, text, text) from public, anon;
revoke all on function public.cancel_member_portal_booking(uuid) from public, anon;
revoke all on function public.create_member_portal_visitor(text, text, text, date, time, text, text, text) from public, anon;
revoke all on function public.update_member_portal_visitor(uuid, text, text, date, time, text, text, text) from public, anon;
revoke all on function public.cancel_member_portal_visitor(uuid) from public, anon;
revoke all on function public.create_member_portal_issue(text, text, text, text, text, text, text) from public, anon;
revoke all on function public.update_member_portal_issue(uuid, text, text, text, text, text, text) from public, anon;

grant execute on function public.list_member_portal_bookable_workspaces() to authenticated;
grant execute on function public.list_member_portal_bookings(integer, timestamptz) to authenticated;
grant execute on function public.list_member_portal_visitors(integer) to authenticated;
grant execute on function public.list_member_portal_service_requests(integer) to authenticated;
grant execute on function public.list_member_portal_announcements(integer) to authenticated;
grant execute on function public.list_member_portal_invoices(integer, date) to authenticated;
grant execute on function public.mark_member_portal_announcement_read(uuid) to authenticated;
grant execute on function public.get_member_portal_profile() to authenticated;
grant execute on function public.request_member_portal_booking(text, uuid, timestamptz, timestamptz, text, text) to authenticated;
grant execute on function public.cancel_member_portal_booking(uuid) to authenticated;
grant execute on function public.create_member_portal_visitor(text, text, text, date, time, text, text, text) to authenticated;
grant execute on function public.update_member_portal_visitor(uuid, text, text, date, time, text, text, text) to authenticated;
grant execute on function public.cancel_member_portal_visitor(uuid) to authenticated;
grant execute on function public.create_member_portal_issue(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.update_member_portal_issue(uuid, text, text, text, text, text, text) to authenticated;

commit;
