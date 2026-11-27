-- Security baseline for the member portal.
-- Apply this after the existing portal field and invoice migrations.
-- Member writes are intentionally narrow; privileged mutations must go through
-- authenticated server APIs or security-definer functions.

begin;

revoke all on table
  public.profiles,
  public.memberships,
  public.rooms,
  public.bookings,
  public.visitors,
  public.issues,
  public.announcements,
  public.invoices,
  public.payments,
  public.working_schedules,
  public.notifications,
  public.audit_logs
from anon, authenticated;

drop policy if exists profiles_self_or_admin on public.profiles;
drop policy if exists rooms_authenticated_read on public.rooms;
drop policy if exists rooms_admin_write on public.rooms;
drop policy if exists bookings_owner_or_admin on public.bookings;
drop policy if exists visitors_owner_or_admin on public.visitors;
drop policy if exists issues_owner_or_admin on public.issues;
drop policy if exists announcements_published_read on public.announcements;
drop policy if exists announcements_admin_write on public.announcements;
drop policy if exists invoices_owner_or_admin on public.invoices;
drop policy if exists payments_owner_or_admin on public.payments;
drop policy if exists schedules_owner_or_admin on public.working_schedules;
drop policy if exists notifications_owner_or_admin on public.notifications;
drop policy if exists audit_admin_read on public.audit_logs;

-- Profiles: members can read their own profile and update only safe contact fields.
grant select on public.profiles to authenticated;
grant update (full_name, phone, company_name, avatar_url) on public.profiles to authenticated;
create policy profiles_read_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_contact_only on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Memberships and schedules are read-only to members.
grant select on public.memberships, public.working_schedules to authenticated;
create policy memberships_read_own_or_admin on public.memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy schedules_read_own_or_admin on public.working_schedules
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Rooms are public to authenticated members only when active.
grant select on public.rooms to authenticated;
create policy rooms_read_active_or_admin on public.rooms
  for select to authenticated
  using (is_active or public.is_admin());

-- Members may request bookings, but cannot approve, reject, or rewrite them.
grant select, insert on public.bookings to authenticated;
create policy bookings_read_own_or_admin on public.bookings
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy bookings_create_pending_for_self on public.bookings
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');

-- Visitor passes are member-created requests and remain member-owned.
grant select, insert on public.visitors to authenticated;
create policy visitors_read_own_or_admin on public.visitors
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy visitors_create_for_self on public.visitors
  for insert to authenticated
  with check (user_id = auth.uid());

-- Issues are member-created requests. Assignment, notes, and status are staff-controlled.
grant select, insert on public.issues to authenticated;
create policy issues_read_own_or_admin on public.issues
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy issues_create_for_self on public.issues
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'open' and assigned_to is null and admin_note is null);

-- Announcements are read-only for members.
grant select on public.announcements to authenticated;
create policy announcements_read_published_or_admin on public.announcements
  for select to authenticated
  using (is_published or public.is_admin());

-- Financial records are strictly read-only for members.
grant select on public.invoices to authenticated;
create policy invoices_read_own_or_admin on public.invoices
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- A member may submit a pending payment proof for their own invoice only.
grant select, insert on public.payments to authenticated;
create policy payments_read_own_invoice_or_admin on public.payments
  for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.invoices i
    where i.id = invoice_id and i.user_id = auth.uid()
  ));
create policy payments_submit_pending_for_own_invoice on public.payments
  for insert to authenticated
  with check (
    status = 'pending'
    and reviewed_at is null
    and reviewed_by is null
    and exists (
      select 1 from public.invoices i
      where i.id = invoice_id and i.user_id = auth.uid()
    )
  );

-- Members can mark their own notifications read, but cannot create/delete them.
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_read_own_or_admin on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy notifications_mark_read on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Audit logs are never writable from the browser and are admin-readable only.
grant select on public.audit_logs to authenticated;
create policy audit_read_admin_only on public.audit_logs
  for select to authenticated
  using (public.is_admin());

commit;
