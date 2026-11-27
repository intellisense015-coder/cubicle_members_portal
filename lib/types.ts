export type Role = "member" | "admin";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed" | "rejected";
export type VisitorStatus = "expected" | "checked_in" | "checked_out" | "cancelled" | "no_show";
export type IssueStatus = "open" | "acknowledged" | "in_progress" | "waiting_for_member" | "resolved" | "closed";
export type InvoiceStatus = "draft" | "issued" | "pending_verification" | "paid" | "overdue" | "void";
export type AnnouncementCategory = "general" | "maintenance" | "emergency" | "event" | "billing";
export type Member = Profile;

export interface Profile { id: string; full_name: string; email: string; phone: string | null; company_name: string | null; avatar_url: string | null; role: Role; office_label: string | null; }
export interface Room { id: string; name: string; floor: string; capacity: number; description: string | null; is_active: boolean; open_time: string; close_time: string; max_duration_minutes: number; }
export interface Booking { id: string; room_id: string; user_id: string; start_at: string; end_at: string; purpose: string; notes?: string | null; status: BookingStatus; client_request_id?: string; room?: Room; profile?: Profile; }
export interface Visitor { id: string; user_id: string; visitor_name: string; company: string | null; visit_date: string; arrival_time: string; purpose?: string | null; phone?: string | null; status: VisitorStatus; notes: string | null; client_request_id?: string; }
export interface Issue { id: string; user_id: string; title: string; description: string; category: string; location: string; priority: "low" | "medium" | "high" | "urgent"; status: IssueStatus; image_url: string | null; admin_note: string | null; assigned_to: string | null; created_at: string; client_request_id?: string; }
export interface IssueUpdate { id: string; issue_id: string; status: IssueStatus; note: string | null; created_at: string; created_by: string | null; }
export interface InvoiceLineItem { label: string; amount: number; }
export interface Invoice { id: string; user_id: string; invoice_number: string; issue_date: string; due_date: string; amount: number; status: InvoiceStatus; description: string; billing_month?: string; line_items?: InvoiceLineItem[]; sent_via?: Array<"email" | "whatsapp">; sent_at?: string | null; pdf_url: string | null; admin_note: string | null; member_payment_status?: "paid" | "pending" | "pending_confirmation"; member_marked_at?: string | null; payment_proof_url?: string | null; payment_reference?: string | null; paid_at?: string | null; }
export interface Payment { id: string; invoice_id: string; proof_url: string | null; status: "pending" | "confirmed" | "rejected"; submitted_at: string; admin_note: string | null; }
export interface Announcement { id: string; title: string; body: string; category: AnnouncementCategory; is_published: boolean; is_pinned: boolean; published_at: string | null; expires_at?: string | null; created_at: string; is_read?: boolean; }
export interface WorkingSchedule { id: string; user_id: string; arrival_time: string; departure_time: string; effective_from?: string | null; active_weekdays: number[]; }
export interface Notification { id: string; user_id: string; announcement_id?: string | null; read_at: string | null; created_at: string; }
export interface Review { id: string; user_id: string; rating: number; title: string; body: string; category: string; status: "pending" | "published"; created_at: string; }
export interface DashboardData { upcomingBookings: Booking[]; openIssues: Issue[]; visitorsToday: Visitor[]; unreadAnnouncements: number; outstandingInvoices: Invoice[]; rooms: Array<Room & { available: boolean; booked_until?: string; booked_slots?: number; available_slots?: number }>; latestAnnouncement: Announcement | null; workingSchedule: WorkingSchedule | null; }
