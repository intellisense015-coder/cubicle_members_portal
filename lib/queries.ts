"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { announcements, bookings, demoDashboard, demoProfile, invoices, issues, reviews, rooms, schedule, visitors } from "./demo-data";
import { readDemoValue, writeDemoValue } from "./demo-storage";
import { demoMode } from "./config";
import { createClient } from "./supabase/client";
import type { Announcement, Booking, DashboardData, Invoice, Issue, Notification, Profile, Review, Room, Visitor, WorkingSchedule } from "./types";

const demoMemberId = demoProfile.id;

function hydrateDemoData() {
  const storedRooms = readDemoValue<typeof rooms | null>("rooms", null); if (storedRooms) { const capacityOverrides: Record<string, number> = { "room-a": 3, "room-1": 7, "room-2": 7 }; rooms.splice(0, rooms.length, ...storedRooms.map((room) => capacityOverrides[room.id] ? { ...room, capacity: capacityOverrides[room.id] } : room)); }
  const storedBookings = readDemoValue<Booking[] | null>("bookings", null); if (storedBookings) { bookings.splice(0, bookings.length, ...storedBookings); }
  const storedVisitors = readDemoValue<Visitor[] | null>("visitors", null); if (storedVisitors) { visitors.splice(0, visitors.length, ...storedVisitors); }
  const storedIssues = readDemoValue<Issue[] | null>("issues", null); if (storedIssues) { issues.splice(0, issues.length, ...storedIssues); }
  const storedInvoices = readDemoValue<Invoice[] | null>("invoices", null); if (storedInvoices) { invoices.splice(0, invoices.length, ...storedInvoices); }
  const storedSchedule = readDemoValue<WorkingSchedule | null>("schedule", null); if (storedSchedule) { Object.assign(schedule, storedSchedule); }
  const storedProfile = readDemoValue<Profile | null>("profile", null); if (storedProfile) { Object.assign(demoProfile, storedProfile); }
  const storedAnnouncements = readDemoValue<typeof announcements | null>("announcements", null); if (storedAnnouncements) { announcements.splice(0, announcements.length, ...storedAnnouncements); }
  const storedReviews = readDemoValue<Review[] | null>("reviews", null); if (storedReviews) { reviews.splice(0, reviews.length, ...storedReviews); }
}

function persistDemoData() { writeDemoValue("bookings", bookings); writeDemoValue("visitors", visitors); writeDemoValue("issues", issues); writeDemoValue("invoices", invoices); writeDemoValue("reviews", reviews); writeDemoValue("schedule", schedule); writeDemoValue("profile", demoProfile); }

export function useDashboard() {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: async (): Promise<DashboardData> => {
      if (!demoMode) {
        const [upcomingBookings, openIssues, visitors, announcements, invoiceRows, availableRooms] = await Promise.all([
          qc.fetchQuery({ queryKey: ["bookings"], queryFn: fetchPortalBookings }),
          qc.fetchQuery({ queryKey: ["issues"], queryFn: fetchPortalIssues }),
          qc.fetchQuery({ queryKey: ["visitors", "mine"], queryFn: fetchPortalVisitors }),
          qc.fetchQuery({ queryKey: ["announcements"], queryFn: fetchPortalAnnouncements }),
          qc.fetchQuery({ queryKey: ["invoices"], queryFn: fetchPortalInvoices }),
          qc.fetchQuery({ queryKey: ["rooms"], queryFn: fetchPortalRooms }),
        ]);
        const today = new Date().toISOString().slice(0, 10);
        const visitorsToday = visitors.filter((visitor) => visitor.visit_date === today);
        const outstandingInvoices = invoiceRows.filter((invoice: Invoice) => invoice.status !== "paid");
        return {
          upcomingBookings,
          openIssues: openIssues.filter((issue: Issue) => !["resolved", "closed", "cancelled"].includes(issue.status)),
          visitorsToday,
          unreadAnnouncements: announcements.filter((announcement) => !announcement.is_read).length,
          outstandingInvoices,
          rooms: availableRooms.map((room) => ({ ...room, available: room.is_active })),
          latestAnnouncement: announcements[0] ?? null,
          workingSchedule: null,
        };
      }
      hydrateDemoData();
      return demoDashboard();
    },
  });
}
async function fetchPortalRooms() {
  const { data, error } = await createClient().rpc("list_member_portal_bookable_workspaces");
  if (error) throw error;
  return ((data ?? []) as Array<{ workspace_id: string; label: string; workspace_type: string; floor_id: string; zone: string; capacity: number | null; status: string; operational_status: string }>).map((workspace) => ({
    id: workspace.workspace_id,
    name: workspace.label,
    floor: workspace.floor_id || workspace.zone,
    capacity: Number(workspace.capacity) || 1,
    description: workspace.workspace_type,
    is_active: workspace.operational_status === "ACTIVE",
    open_time: "09:00",
    close_time: "21:00",
    max_duration_minutes: 120,
  })) satisfies Room[];
}

async function fetchPortalBookings() {
  const { data, error } = await createClient().rpc("list_member_portal_bookings", { p_limit: 50, p_before: null });
  if (error) throw error;
  return (data ?? []) as Booking[];
}

async function fetchPortalVisitors() {
  const { data, error } = await createClient().rpc("list_member_portal_visitors", { p_limit: 50 });
  if (error) throw error;
  return (data ?? []) as Visitor[];
}

async function fetchPortalIssues(): Promise<Issue[]> {
  const { data, error } = await createClient().rpc("list_member_portal_service_requests", { p_limit: 50 });
  if (error) throw error;
  const rows = (data ?? []) as Array<Issue & { request_type?: string }>;
  return rows.filter((item) => item.request_type === "issue");
}

async function fetchPortalAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await createClient().rpc("list_member_portal_announcements", { p_limit: 50 });
  if (error) throw error;
  const isActive = (announcement: Announcement) => announcement.is_published && (!announcement.expires_at || new Date(`${announcement.expires_at}T23:59:59`).getTime() >= Date.now());
  const rows = (data ?? []) as Announcement[];
  return rows.filter(isActive);
}

export function useRooms() { return useQuery({ queryKey: ["rooms"], queryFn: async () => { if (!demoMode) return fetchPortalRooms(); hydrateDemoData(); return rooms.filter((room) => room.is_active); } }); }
export function useBookings() { const qc = useQueryClient(); return useQuery({ queryKey: ["bookings"], queryFn: async () => { if (!demoMode) { const [items, availableRooms] = await Promise.all([fetchPortalBookings(), qc.fetchQuery({ queryKey: ["rooms"], queryFn: fetchPortalRooms })]); const roomById = new Map(availableRooms.map((room) => [room.id, room])); return items.map((booking) => ({ ...booking, room: roomById.get(booking.room_id) })); } hydrateDemoData(); return bookings; } }); }
export function useVisitors(options?: { all?: boolean }) { return useQuery<Visitor[]>({ queryKey: ["visitors", options?.all ? "all" : "mine"], queryFn: async (): Promise<Visitor[]> => { if (!demoMode) { if (options?.all) throw new Error("All visitor records are restricted to the admin workspace."); const { data, error } = await createClient().rpc("list_member_portal_visitors", { p_limit: 50 }); if (error) throw error; return (data ?? []) as Visitor[]; } hydrateDemoData(); return options?.all ? visitors : visitors.filter((visitor) => visitor.user_id === demoMemberId); } }); }
export function useIssues() { const qc = useQueryClient(); useEffect(() => { const refresh = () => { void qc.invalidateQueries({ queryKey: ["issues"] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); }; window.addEventListener("storage", refresh); window.addEventListener("cubicle-demo-sync", refresh); return () => { window.removeEventListener("storage", refresh); window.removeEventListener("cubicle-demo-sync", refresh); }; }, [qc]); return useQuery<Issue[]>({ queryKey: ["issues"], queryFn: async (): Promise<Issue[]> => { if (!demoMode) return fetchPortalIssues(); hydrateDemoData(); return issues; } }); }
type MemberPortalInvoiceRow = { id: string; invoice_number: string; issue_date: string; due_date: string; amount: number | string; status: string; description: string; billing_month: string | null; line_items: Array<{ label: string; amount: number | string }> | null };

function mapMemberPortalInvoice(invoice: MemberPortalInvoiceRow): Invoice {
  const status: Invoice["status"] = invoice.status === "paid"
    ? "paid"
    : invoice.status === "overdue"
      ? "overdue"
      : invoice.status === "void" || invoice.status === "cancelled"
        ? "void"
        : invoice.status === "draft"
          ? "draft"
          : invoice.status === "pending_verification"
            ? "pending_verification"
            : "issued";
  return {
    id: invoice.id,
    user_id: "",
    invoice_number: invoice.invoice_number,
    issue_date: invoice.issue_date,
    due_date: invoice.due_date,
    amount: Number(invoice.amount) || 0,
    status,
    description: invoice.description,
    billing_month: invoice.billing_month || undefined,
    line_items: (invoice.line_items ?? []).map((item) => ({ label: item.label, amount: Number(item.amount) || 0 })),
    pdf_url: null,
    admin_note: null,
  };
}

async function fetchPortalInvoices(): Promise<Invoice[]> {
  const { data, error } = await createClient().rpc("list_member_portal_invoices", { p_limit: 50, p_before: null });
  if (error) throw error;
  const rows = (data ?? []) as MemberPortalInvoiceRow[];
  return rows.map(mapMemberPortalInvoice);
}

export function useInvoices() { return useQuery<Invoice[]>({ queryKey: ["invoices"], queryFn: async (): Promise<Invoice[]> => { if (!demoMode) return fetchPortalInvoices(); hydrateDemoData(); return invoices; } }); }
export function useAnnouncements() { return useQuery<Announcement[]>({ queryKey: ["announcements"], queryFn: async (): Promise<Announcement[]> => { if (!demoMode) return fetchPortalAnnouncements(); const isActive = (announcement: Announcement) => announcement.is_published && (!announcement.expires_at || new Date(`${announcement.expires_at}T23:59:59`).getTime() >= Date.now()); hydrateDemoData(); return announcements.filter(isActive); } }); }
async function fetchPortalReviews(): Promise<Review[]> { const { data, error } = await createClient().rpc("list_member_portal_reviews", { p_limit: 50 }); if (error) throw error; return (data ?? []) as Review[]; }
export function useReviews() { return useQuery<Review[]>({ queryKey: ["reviews"], queryFn: async () => { if (!demoMode) return fetchPortalReviews(); hydrateDemoData(); return reviews.filter((review) => review.user_id === demoMemberId); } }); }
export function useSubmitReview() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Omit<Review, "id" | "user_id" | "created_at" | "status">) => { if (!demoMode) { const { data, error } = await createClient().rpc("submit_member_portal_review", { p_rating: value.rating, p_feedback: `[${value.category}] ${value.title}\n\n${value.body}`, p_period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10) }); if (error) throw error; return data as Review; } hydrateDemoData(); const created: Review = { ...value, id: crypto.randomUUID(), user_id: demoMemberId, status: "pending", created_at: new Date().toISOString() }; reviews.unshift(created); persistDemoData(); return created; }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["reviews"] }); } }); }
export function useMarkAnnouncementRead() { const qc = useQueryClient(); return useMutation({ mutationFn: async (id: string) => { if (!demoMode) { const { error } = await createClient().rpc("mark_member_portal_announcement_read", { p_announcement_id: id }); if (error) throw error; return id; } return id; }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["announcements"] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); } }); }
export function useNotifications() { return useQuery<Notification[]>({ queryKey: ["notifications"], queryFn: async () => { if (!demoMode) return []; return []; } }); }
export function useProfile() { return useQuery<Profile>({ queryKey: ["profile"], queryFn: async (): Promise<Profile> => { if (!demoMode) { const { data, error } = await createClient().rpc("get_member_portal_profile"); if (error) throw error; const row = Array.isArray(data) ? data[0] : data; if (!row) throw new Error("Member profile is not available."); return { id: row.user_id, full_name: row.full_name, email: row.email, phone: row.phone, company_name: row.company_name, avatar_url: row.avatar_url, role: "member", office_label: row.office_label }; } hydrateDemoData(); return demoProfile; } }); }
export function useMember() { return useProfile(); }
export function useUpdateProfile() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Pick<Profile, "id" | "full_name" | "phone" | "company_name" | "avatar_url">) => { if (!demoMode) throw new Error("Profile changes must be requested from the workspace team."); hydrateDemoData(); Object.assign(demoProfile, value); persistDemoData(); return demoProfile; }, onSuccess: (value) => { qc.setQueryData(["profile"], value); } }); }
export function useWorkingSchedule() { return useQuery<WorkingSchedule | null>({ queryKey: ["schedule"], queryFn: async () => { if (!demoMode) return null; hydrateDemoData(); return schedule; } }); }
export function useSchedule() { return useWorkingSchedule(); }
export function useUpdateSchedule() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: WorkingSchedule) => { if (!demoMode) throw new Error("Schedule changes are managed by the workspace team."); hydrateDemoData(); Object.assign(schedule, value); persistDemoData(); return schedule; }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["schedule"] }); } }); }
function invalidate(qc: ReturnType<typeof useQueryClient>, key: string) { void qc.invalidateQueries({ queryKey: [key] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); }
export function useCreateBooking() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Booking) => { if (!demoMode) { const { data, error } = await createClient().rpc("request_member_portal_booking", { p_client_request_id: value.client_request_id || crypto.randomUUID(), p_workspace_id: value.room_id, p_start_at: new Date(value.start_at).toISOString(), p_end_at: new Date(value.end_at).toISOString(), p_purpose: value.purpose, p_notes: value.notes || null }); if (error) throw error; return { ...(data as Booking), room: value.room }; } hydrateDemoData(); const conflict = bookings.some((booking) => booking.room_id === value.room_id && ["pending", "confirmed"].includes(booking.status) && value.start_at < booking.end_at && value.end_at > booking.start_at); if (conflict) throw new Error("That room is already booked for this time."); const created = { ...value, status: "confirmed" as const }; bookings.push(created); persistDemoData(); return created; }, onSuccess: () => invalidate(qc, "bookings") }); }
export function useCancelBooking() { const qc = useQueryClient(); return useMutation({ mutationFn: async (id: string) => { if (!demoMode) { const { data, error } = await createClient().rpc("cancel_member_portal_booking", { p_booking_id: id }); if (error) throw error; return (data as Booking).id; } hydrateDemoData(); const item = bookings.find((booking) => booking.id === id); if (item) item.status = "cancelled"; persistDemoData(); return id; }, onSuccess: () => invalidate(qc, "bookings") }); }
export function useCreateVisitor() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Visitor) => { if (!demoMode) { const { data, error } = await createClient().rpc("create_member_portal_visitor", { p_client_request_id: value.client_request_id || crypto.randomUUID(), p_visitor_name: value.visitor_name, p_company: value.company, p_visit_date: value.visit_date, p_arrival_time: value.arrival_time, p_purpose: value.purpose || null, p_phone: value.phone || null, p_notes: value.notes }); if (error) throw error; return data as Visitor; } hydrateDemoData(); visitors.push(value); persistDemoData(); return value; }, onSuccess: () => invalidate(qc, "visitors") }); }
export function useUpdateVisitor() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Visitor) => { if (!demoMode) { const { data, error } = await createClient().rpc("update_member_portal_visitor", { p_visitor_id: value.id, p_visitor_name: value.visitor_name, p_company: value.company, p_visit_date: value.visit_date, p_arrival_time: value.arrival_time, p_purpose: value.purpose || null, p_phone: value.phone || null, p_notes: value.notes }); if (error) throw error; return data as Visitor; } hydrateDemoData(); const index = visitors.findIndex((item) => item.id === value.id && item.user_id === value.user_id); if (index >= 0) visitors[index] = value; persistDemoData(); return value; }, onSuccess: () => invalidate(qc, "visitors") }); }
export function useCancelVisitor() { const qc = useQueryClient(); return useMutation({ mutationFn: async (id: string) => { if (!demoMode) { const { data, error } = await createClient().rpc("cancel_member_portal_visitor", { p_visitor_id: id }); if (error) throw error; return (data as Visitor).id; } hydrateDemoData(); const item = visitors.find((visitor) => visitor.id === id && visitor.user_id === demoMemberId); if (item) item.status = "cancelled"; persistDemoData(); return id; }, onSuccess: () => invalidate(qc, "visitors") }); }
export function useCreateIssue() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Issue) => { if (!demoMode) { const { data, error } = await createClient().rpc("create_member_portal_issue", { p_client_request_id: value.client_request_id || crypto.randomUUID(), p_title: value.title, p_description: value.description, p_category: value.category, p_location: value.location, p_priority: value.priority, p_image_url: value.image_url?.startsWith("https://") ? value.image_url : null }); if (error) throw error; return data as Issue; } hydrateDemoData(); issues.push(value); persistDemoData(); return value; }, onSuccess: () => invalidate(qc, "issues") }); }
export function useUpdateIssue() { const qc = useQueryClient(); return useMutation({ mutationFn: async (value: Issue) => { if (!demoMode) { const { data, error } = await createClient().rpc("update_member_portal_issue", { p_issue_id: value.id, p_title: value.title, p_description: value.description, p_category: value.category, p_location: value.location, p_priority: value.priority, p_image_url: value.image_url?.startsWith("https://") ? value.image_url : null }); if (error) throw error; return data as Issue; } hydrateDemoData(); const index = issues.findIndex((item) => item.id === value.id && item.user_id === value.user_id); if (index >= 0) issues[index] = value; persistDemoData(); return value; }, onSuccess: () => invalidate(qc, "issues") }); }
export function useUpdateIssueStatus() { const qc = useQueryClient(); return useMutation({ mutationFn: async ({ id, status }: { id: string; status: Issue["status"] }) => { if (!demoMode) throw new Error("Issue status is managed by the workspace team."); hydrateDemoData(); const issue = issues.find((item) => item.id === id); if (issue) issue.status = status; persistDemoData(); return { id, status }; }, onSuccess: () => invalidate(qc, "issues") }); }
export function useSubmitPaymentProof() { const qc = useQueryClient(); return useMutation({ mutationFn: async ({ invoiceId, proofUrl }: { invoiceId: string; proofUrl: string }) => { if (!demoMode) throw new Error("Payment proof must be submitted through the workspace billing team."); const submittedAt = new Date().toISOString(); hydrateDemoData(); const item = invoices.find((invoice) => invoice.id === invoiceId); if (item) { item.member_payment_status = "pending_confirmation"; item.payment_proof_url = proofUrl; item.member_marked_at = submittedAt; } persistDemoData(); return invoiceId; }, onSuccess: () => invalidate(qc, "invoices") }); }
export function useMarkInvoicePayment() { const qc = useQueryClient(); return useMutation({ mutationFn: async ({ id, status }: { id: string; status: "paid" | "pending" }) => { if (!demoMode) throw new Error("Invoice payment status is managed by the workspace billing team."); const markedAt = status === "paid" ? new Date().toISOString() : null; hydrateDemoData(); const item = invoices.find((invoice) => invoice.id === id); if (item) { item.member_payment_status = status; item.member_marked_at = markedAt; } persistDemoData(); return { id, status, markedAt }; }, onSuccess: () => invalidate(qc, "invoices") }); }
export function useSignIn() { return useMutation({ mutationFn: async ({ email }: { email: string; password: string }) => ({ email }) }); }
export { demoMode };
