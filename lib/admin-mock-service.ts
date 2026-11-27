"use client";

import { announcements as seedAnnouncements, bookings as seedBookings, demoProfile, invoices as seedInvoices, issues as seedIssues, reviews as seedReviews, rooms as seedRooms, schedule as seedSchedule, visitors as seedVisitors } from "./demo-data";
import { setDemoMemberPortalAccess } from "./demo-auth";
import { readDemoValue, writeDemoValue } from "./demo-storage";
import type { Announcement, BookingStatus, IssueStatus } from "./types";
import type { AdminAuditLog, AdminBooking, AdminIssue, AdminIssueStatus, AdminInvoice, AdminMember, AdminNotification, AdminReview, AdminRoom, AdminSchedule, AdminState, AdminVisitor, CreateInvoiceInput, CreateMemberInput, CreateRoomInput, MemberAccountStatus, PortalAccessStatus } from "./admin-types";

const STORAGE_KEY = "admin-state";
let memoryState: AdminState | null = null;

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isoDaysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function makeNotification(type: AdminNotification["type"], title: string, description: string, recordId?: string): AdminNotification {
  return { id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, title, description, recipient: "Admin team", record_id: recordId ?? null, read_at: null, created_at: new Date().toISOString() };
}

function makeAudit(action: string, entityType: string, entityId: string | null, metadata: Record<string, unknown>, actorName = "Admin team"): AdminAuditLog {
  return { id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, actor_id: "admin-demo", actor_name: actorName, action, entity_type: entityType, entity_id: entityId, metadata, created_at: new Date().toISOString() };
}

function archiveExpiredAnnouncements() {
  const current = state();
  let changed = false;
  current.announcements.forEach((announcement) => {
    if (!announcement.is_published || !announcement.expires_at) return;
    const expiry = new Date(`${announcement.expires_at}T23:59:59`).getTime();
    if (!Number.isNaN(expiry) && expiry < Date.now()) {
      announcement.is_published = false;
      changed = true;
    }
  });
  if (changed) persist();
}

function seedState(): AdminState {
  const sara: AdminMember = { id: "member-sara", full_name: "Sara Ahmed", email: "sara@mosaiclabs.pk", phone: "+92 301 5550102", company_name: "Mosaic Labs", avatar_url: null, role: "member", office_label: "Office 4 · 4-person", join_date: "2026-03-12", membership_plan: "Dedicated office", membership_status: "active", portal_access_status: "open", assigned_space: "Office 4", last_active_at: new Date().toISOString() };
  const ahmed: AdminMember = { ...demoProfile, join_date: "2026-01-15", membership_plan: "Private office", membership_status: "active", portal_access_status: "open", assigned_space: "Office 7", last_active_at: new Date().toISOString() };
  const members = [ahmed, sara];
  const rooms: AdminRoom[] = seedRooms.map((room, index) => ({ ...room, type: index < 2 ? "Huddle room" : "Meeting room", amenities: ["Display", "Whiteboard", index % 2 ? "Natural light" : "Video calls"], image_url: null, rules: { min_duration_minutes: 30, max_duration_minutes: room.max_duration_minutes, lead_time_hours: 1, advance_days: 30, approval_required: room.name.includes("Meeting") } }));
  const bookings: AdminBooking[] = seedBookings.map((booking, index) => ({ ...booking, profile: ahmed, created_at: isoDaysAgo(index + 1), admin_note: null, rejection_reason: null }));
  const schedules: AdminSchedule[] = [{ ...seedSchedule, profile: ahmed, assigned_space: ahmed.assigned_space }];
  const visitors: AdminVisitor[] = seedVisitors.map((visitor) => ({ ...visitor, profile: visitor.user_id === ahmed.id ? ahmed : sara, checked_in_at: visitor.status === "checked_in" ? isoDaysAgo(0) : null, checked_out_at: null }));
  const issues: AdminIssue[] = seedIssues.map((issue) => ({ ...issue, profile: ahmed, updates: [{ id: `update-${issue.id}`, issue_id: issue.id, status: issue.status as AdminIssueStatus, note: issue.admin_note ?? "Issue reported by member.", created_at: issue.created_at, created_by: "The Cubicle team" }] }));
  const invoices: AdminInvoice[] = seedInvoices.map((invoice) => ({ ...invoice, profile: ahmed, payment_method: invoice.status === "paid" ? "Bank transfer" : null, payment_reference: invoice.status === "paid" ? "TC-PAY-041" : null, paid_at: invoice.status === "paid" ? "2026-04-08T10:30:00" : null }));
  const notificationSeed: AdminNotification[] = [
    makeNotification("booking", "Booking request needs review", "Ahmed Khan requested Meeting Room 1 for a client review.", "booking-2"),
    makeNotification("issue", "Issue is in progress", "The AC issue in Office 7 has been assigned to a technician.", "issue-1"),
    makeNotification("invoice", "Payment status update", "A member marked an invoice as paid and is waiting for verification.", "invoice-1"),
  ];
  notificationSeed[1].read_at = isoDaysAgo(0);
  const reviews: AdminReview[] = seedReviews.map((review) => ({ ...review, profile: ahmed, reviewed_at: review.status === "published" ? review.created_at : null, admin_note: null }));
  return { members, rooms, bookings, schedules, visitors, issues, announcements: copy(seedAnnouncements), invoices, notifications: notificationSeed, reviews, audit_logs: [] };
}

function syncSharedMemberData(value: AdminState) {
  writeDemoValue("bookings", value.bookings);
  writeDemoValue("visitors", value.visitors);
  writeDemoValue("issues", value.issues);
  writeDemoValue("invoices", value.invoices);
  writeDemoValue("rooms", value.rooms);
  writeDemoValue("announcements", value.announcements);
  writeDemoValue("profile", value.members[0]);
}

function mergeSharedMemberBookings() {
  if (!memoryState) return;
  const sharedBookings = readDemoValue<Array<Partial<AdminBooking>>>("bookings", []);
  for (const shared of sharedBookings) {
    if (!shared.id || !shared.room_id || !shared.user_id || !shared.start_at || !shared.end_at || !shared.purpose || !shared.status) continue;
    const existing = memoryState.bookings.find((booking) => booking.id === shared.id);
    const room = memoryState.rooms.find((item) => item.id === shared.room_id);
    const profile = memoryState.members.find((member) => member.id === shared.user_id);
    const normalizedStatus = shared.status === "pending" ? "confirmed" : shared.status;
    if (existing) {
      Object.assign(existing, shared, { status: normalizedStatus, room: shared.room ?? room, profile: shared.profile ?? profile });
    } else {
      memoryState.bookings.push({ ...shared, status: normalizedStatus, room, profile, created_at: shared.created_at ?? new Date().toISOString(), admin_note: shared.admin_note ?? null, rejection_reason: shared.rejection_reason ?? null } as AdminBooking);
    }
  }
}

function mergeSharedMemberVisitors() {
  if (!memoryState) return;
  const sharedVisitors = readDemoValue<Array<Partial<AdminVisitor>>>("visitors", []);
  for (const shared of sharedVisitors) {
    if (!shared.id || !shared.user_id || !shared.visitor_name || !shared.visit_date || !shared.arrival_time || !shared.status) continue;
    const existing = memoryState.visitors.find((visitor) => visitor.id === shared.id);
    const profile = memoryState.members.find((member) => member.id === shared.user_id);
    if (existing) {
      Object.assign(existing, shared, {
        profile: shared.profile ?? profile,
        checked_in_at: shared.status === "checked_in" ? existing.checked_in_at ?? new Date().toISOString() : existing.checked_in_at,
        checked_out_at: shared.status === "checked_out" ? existing.checked_out_at ?? new Date().toISOString() : existing.checked_out_at,
      });
    } else {
      memoryState.visitors.push({
        ...shared,
        profile,
        checked_in_at: shared.status === "checked_in" ? new Date().toISOString() : null,
        checked_out_at: shared.status === "checked_out" ? new Date().toISOString() : null,
      } as AdminVisitor);
    }
  }
}

function state(): AdminState {
  if (memoryState) {
    mergeSharedMemberBookings();
    mergeSharedMemberVisitors();
    return memoryState;
  }
  const stored = readDemoValue<AdminState | null>(STORAGE_KEY, null);
  memoryState = stored?.members?.length ? stored : seedState();
  if (!memoryState.reviews) {
    const defaultMember = memoryState.members.find((member) => member.id === demoProfile.id);
    memoryState.reviews = seedReviews.map((review) => ({ ...review, profile: defaultMember, reviewed_at: review.status === "published" ? review.created_at : null, admin_note: null }));
  }
  memoryState.audit_logs ??= [];
  memoryState.members.forEach((member) => { member.portal_access_status ??= member.membership_status === "active" ? "open" : member.membership_status; });
  memoryState.bookings.forEach((booking) => {
    if (booking.status === "pending") booking.status = "confirmed";
  });
  mergeSharedMemberBookings();
  mergeSharedMemberVisitors();
  return memoryState;
}

function persist() {
  if (!memoryState) return;
  writeDemoValue(STORAGE_KEY, memoryState);
  syncSharedMemberData(memoryState);
}

async function settle<T>(value: T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 120));
  return copy(value);
}

export async function getAdminState() { archiveExpiredAnnouncements(); return settle(state()); }
export async function listAdminMembers() { return settle(state().members); }
export async function listAdminRooms() { return settle(state().rooms); }
export async function listAdminBookings() { return settle(state().bookings); }
export async function listAdminSchedules() { return settle(state().schedules); }
export async function listAdminVisitors() { return settle(state().visitors); }
export async function listAdminIssues() { return settle(state().issues); }
export async function listAdminAnnouncements() { archiveExpiredAnnouncements(); return settle(state().announcements); }
export async function listAdminInvoices() { return settle(state().invoices); }
export async function listAdminNotifications() { return settle(state().notifications); }
export async function listAdminReviews() { return settle(state().reviews); }
export async function listAdminAuditLogs() { return settle(state().audit_logs); }

export async function createAdminMember(input: CreateMemberInput) {
  const member: AdminMember = { id: `member-${Date.now()}`, full_name: input.full_name, email: input.email, phone: input.phone || null, company_name: input.company_name || null, avatar_url: null, role: "member", office_label: input.assigned_space, join_date: input.join_date, membership_plan: input.membership_plan, membership_status: input.membership_status, portal_access_status: input.membership_status === "active" ? "open" : input.membership_status, assigned_space: input.assigned_space, last_active_at: new Date().toISOString() };
  state().members.unshift(member);
  state().notifications.unshift(makeNotification("system", "New member added", `${member.full_name} was added to the member directory.`, member.id));
  persist();
  return settle(member);
}

export async function updateAdminMember(id: string, input: Partial<CreateMemberInput>) {
  const member = state().members.find((item) => item.id === id);
  if (!member) throw new Error("Member not found");
  Object.assign(member, input, { office_label: input.assigned_space ?? member.assigned_space });
  persist();
  return settle(member);
}

export async function updateMemberStatus(id: string, membershipStatus: MemberAccountStatus) {
  const member = state().members.find((item) => item.id === id);
  if (!member) throw new Error("Member not found");
  member.membership_status = membershipStatus;
  member.portal_access_status = membershipStatus === "active" ? "open" : membershipStatus;
  if (id === demoProfile.id) setDemoMemberPortalAccess(member.portal_access_status);
  state().audit_logs.unshift(makeAudit(`member.${membershipStatus}`, "member", id, { membership_status: membershipStatus, portal_access_status: member.portal_access_status }, "Admin demo"));
  state().notifications.unshift(makeNotification("system", `Member ${membershipStatus}`, `${member.full_name} is now ${membershipStatus}.`, id));
  persist();
  return settle(member);
}

export async function updateMemberPortalAccess(id: string, accessStatus: PortalAccessStatus, reviewId?: string) {
  const member = state().members.find((item) => item.id === id);
  if (!member) throw new Error("Member not found");
  if (accessStatus === "open" && reviewId) {
    const review = state().reviews.find((item) => item.id === reviewId && item.user_id === id);
    if (!review) throw new Error("The selected review does not belong to this member.");
    review.status = "published";
    review.reviewed_at = new Date().toISOString();
  }
  member.portal_access_status = accessStatus;
  if (id === demoProfile.id) setDemoMemberPortalAccess(accessStatus);
  state().audit_logs.unshift(makeAudit(`member.portal_${accessStatus}`, "member_portal_access", id, { access_status: accessStatus, review_id: reviewId ?? null }, "Admin demo"));
  state().notifications.unshift(makeNotification("system", "Member portal access updated", `${member.full_name}'s portal is now ${accessStatus.replaceAll("_", " ")}.`, id));
  persist();
  return settle(member);
}

export async function submitDemoMemberReview(input: { rating: number; title: string; body: string; category: string }) {
  const currentPeriod = new Date().toISOString().slice(0, 7);
  const duplicate = state().reviews.find((review) => review.user_id === demoProfile.id && review.created_at.slice(0, 7) === currentPeriod);
  if (duplicate) throw new Error("A review for this month has already been submitted.");
  const review: AdminReview = { id: `review-${Date.now()}`, user_id: demoProfile.id, rating: input.rating, title: input.title, body: input.body, category: input.category, status: "pending", created_at: new Date().toISOString(), profile: state().members.find((member) => member.id === demoProfile.id), reviewed_at: null, admin_note: null };
  state().reviews.unshift(review);
  const member = state().members.find((item) => item.id === demoProfile.id);
  if (member) member.portal_access_status = "review_pending";
  state().audit_logs.unshift(makeAudit("review.submitted", "member_review", review.id, { member_id: demoProfile.id, period: currentPeriod }, "Member demo"));
  setDemoMemberPortalAccess("review_pending");
  persist();
  return settle(review);
}

export async function moderateAdminReview(id: string, status: "pending" | "published", adminNote = "") {
  const review = state().reviews.find((item) => item.id === id);
  if (!review) throw new Error("Review not found");
  review.status = status;
  review.admin_note = adminNote || review.admin_note || null;
  review.reviewed_at = status === "published" ? new Date().toISOString() : review.reviewed_at ?? null;
  state().audit_logs.unshift(makeAudit(`review.${status}`, "member_review", id, { status, admin_note: adminNote || null }, "Admin demo"));
  persist();
  return settle(review);
}

export async function createAdminRoom(input: CreateRoomInput) {
  const room: AdminRoom = { id: `room-${Date.now()}`, name: input.name, type: input.type, capacity: input.capacity, floor: input.floor, open_time: input.open_time, close_time: input.close_time, max_duration_minutes: 120, description: input.description || null, is_active: input.is_active, amenities: ["Display", "Whiteboard"], image_url: input.image_url ?? null, rules: { min_duration_minutes: 30, max_duration_minutes: 120, lead_time_hours: 1, advance_days: 30, approval_required: false } };
  state().rooms.push(room);
  persist();
  return settle(room);
}

export async function updateAdminRoom(id: string, input: Partial<CreateRoomInput>) {
  const room = state().rooms.find((item) => item.id === id);
  if (!room) throw new Error("Room not found");
  Object.assign(room, input);
  persist();
  return settle(room);
}

export async function toggleAdminRoom(id: string) {
  const room = state().rooms.find((item) => item.id === id);
  if (!room) throw new Error("Room not found");
  room.is_active = !room.is_active;
  persist();
  return settle(room);
}

export async function updateAdminBooking(id: string, status: BookingStatus, note?: string) {
  const booking = state().bookings.find((item) => item.id === id);
  if (!booking) throw new Error("Booking not found");
  if (status === "confirmed") {
    const conflict = state().bookings.some((item) => item.id !== id && item.room_id === booking.room_id && item.status === "confirmed" && item.start_at < booking.end_at && item.end_at > booking.start_at);
    if (conflict) throw new Error("This room has a confirmed booking at that time.");
  }
  booking.status = status;
  booking.admin_note = note ?? booking.admin_note;
  if (status === "rejected") booking.rejection_reason = note ?? "The request could not be approved.";
  state().notifications.unshift(makeNotification("booking", `Booking ${status}`, `${booking.profile?.full_name ?? "A member"}'s booking is now ${status}.`, id));
  persist();
  return settle(booking);
}

export async function updateAdminVisitor(id: string, status: AdminVisitor["status"]) {
  const visitor = state().visitors.find((item) => item.id === id);
  if (!visitor) throw new Error("Visitor not found");
  visitor.status = status;
  visitor.checked_in_at = status === "checked_in" ? new Date().toISOString() : visitor.checked_in_at;
  visitor.checked_out_at = status === "checked_out" ? new Date().toISOString() : visitor.checked_out_at;
  state().notifications.unshift(makeNotification("visitor", `Visitor ${status.replace("_", " ")}`, `${visitor.visitor_name}'s visitor record was updated.`, id));
  persist();
  return settle(visitor);
}

export async function updateAdminIssue(id: string, status: AdminIssueStatus, note: string) {
  const issue = state().issues.find((item) => item.id === id);
  if (!issue) throw new Error("Issue not found");
  issue.status = status as IssueStatus;
  issue.admin_note = note || issue.admin_note;
  issue.updates.push({ id: `update-${Date.now()}`, issue_id: id, status, note: note || `Status changed to ${status.replace("_", " ")}.`, created_at: new Date().toISOString(), created_by: "Admin team" });
  state().notifications.unshift(makeNotification("issue", "Issue update added", `${issue.title} is now ${status.replace("_", " ")}.`, id));
  persist();
  return settle(issue);
}

export async function createAdminAnnouncement(input: Pick<Announcement, "title" | "body" | "category" | "expires_at"> & { is_published: boolean }) {
  const announcement: Announcement = { id: `announcement-${Date.now()}`, title: input.title, body: input.body, category: input.category, is_published: input.is_published, is_pinned: false, published_at: input.is_published ? new Date().toISOString() : null, expires_at: input.expires_at || null, created_at: new Date().toISOString() };
  state().announcements.unshift(announcement);
  state().notifications.unshift(makeNotification("announcement", input.is_published ? "Announcement published" : "Announcement saved as draft", announcement.title, announcement.id));
  persist();
  return settle(announcement);
}

export async function updateAdminAnnouncement(id: string, changes: Partial<Pick<Announcement, "is_published" | "is_pinned" | "title" | "body" | "category" | "expires_at">>) {
  const announcement = state().announcements.find((item) => item.id === id);
  if (!announcement) throw new Error("Announcement not found");
  Object.assign(announcement, changes);
  if (changes.is_published && !announcement.published_at) announcement.published_at = new Date().toISOString();
  persist();
  return settle(announcement);
}

export async function createAdminInvoice(input: CreateInvoiceInput) {
  const member = state().members.find((item) => item.id === input.user_id);
  const invoice: AdminInvoice = { id: `invoice-${Date.now()}`, user_id: input.user_id, invoice_number: input.invoice_number, issue_date: input.issue_date, due_date: input.due_date, amount: input.amount, status: "issued", description: input.description, billing_month: input.billing_month, pdf_url: null, admin_note: null, member_payment_status: "pending", member_marked_at: null, profile: member, payment_method: null, payment_reference: null, paid_at: null };
  state().invoices.unshift(invoice);
  state().notifications.unshift(makeNotification("invoice", "Invoice assigned", `${invoice.invoice_number} was assigned to ${member?.full_name ?? "a member"}.`, invoice.id));
  persist();
  return settle(invoice);
}

export async function verifyAdminInvoice(id: string, paymentMethod: string) {
  const invoice = state().invoices.find((item) => item.id === id);
  if (!invoice) throw new Error("Invoice not found");
  invoice.status = "paid";
  invoice.member_payment_status = "paid";
  invoice.payment_method = paymentMethod;
  invoice.paid_at = new Date().toISOString();
  state().notifications.unshift(makeNotification("invoice", "Payment verified", `${invoice.invoice_number} was marked paid.`, id));
  persist();
  return settle(invoice);
}

export async function markAdminNotificationRead(id: string) {
  const notification = state().notifications.find((item) => item.id === id);
  if (notification) notification.read_at = new Date().toISOString();
  persist();
  return settle(notification);
}

export async function markAllAdminNotificationsRead() {
  state().notifications.forEach((notification) => { notification.read_at = notification.read_at ?? new Date().toISOString(); });
  persist();
  return settle(state().notifications);
}
