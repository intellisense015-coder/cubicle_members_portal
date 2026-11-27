import type { Announcement, Booking, Issue, Invoice, Profile, Review, Room, Visitor, WorkingSchedule } from "./types";

export type MemberAccountStatus = "active" | "suspended" | "deactivated";
export type RoomType = "Huddle room" | "Meeting room";
export type AdminBookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";
export type AdminIssueStatus = "open" | "acknowledged" | "in_progress" | "waiting_for_member" | "resolved" | "closed";
export type NotificationType = "booking" | "visitor" | "issue" | "announcement" | "invoice" | "system";
export type PortalAccessStatus = "open" | "review_required" | "review_pending" | "suspended" | "deactivated";

export interface AdminMember extends Profile {
  join_date: string;
  membership_plan: string;
  membership_status: MemberAccountStatus;
  portal_access_status: PortalAccessStatus;
  assigned_space: string;
  last_active_at: string;
}

export interface RoomBookingRules {
  min_duration_minutes: number;
  max_duration_minutes: number;
  lead_time_hours: number;
  advance_days: number;
  approval_required: boolean;
}

export interface AdminRoom extends Room {
  type: RoomType;
  amenities: string[];
  image_url: string | null;
  rules: RoomBookingRules;
}

export interface AdminBooking extends Booking {
  created_at: string;
  admin_note: string | null;
  rejection_reason: string | null;
}

export interface AdminSchedule extends WorkingSchedule {
  profile?: AdminMember;
  assigned_space: string;
}

export interface AdminVisitor extends Visitor {
  profile?: AdminMember;
  checked_in_at?: string | null;
  checked_out_at?: string | null;
}

export interface AdminIssueUpdate {
  id: string;
  issue_id: string;
  status: AdminIssueStatus;
  note: string;
  created_at: string;
  created_by: string;
}

export interface AdminIssue extends Issue {
  profile?: AdminMember;
  updates: AdminIssueUpdate[];
}

export interface AdminInvoice extends Invoice {
  profile?: AdminMember;
  payment_method?: string | null;
  payment_reference?: string | null;
  paid_at?: string | null;
}

export interface AdminNotification {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  recipient: string;
  record_id?: string | null;
  read_at: string | null;
  created_at: string;
}

export interface AdminReview extends Review {
  profile?: AdminMember;
  reviewed_at?: string | null;
  admin_note?: string | null;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminState {
  members: AdminMember[];
  rooms: AdminRoom[];
  bookings: AdminBooking[];
  schedules: AdminSchedule[];
  visitors: AdminVisitor[];
  issues: AdminIssue[];
  announcements: Announcement[];
  invoices: AdminInvoice[];
  notifications: AdminNotification[];
  reviews: AdminReview[];
  audit_logs: AdminAuditLog[];
}

export interface CreateMemberInput {
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  join_date: string;
  membership_plan: string;
  assigned_space: string;
  membership_status: MemberAccountStatus;
}

export interface CreateRoomInput {
  name: string;
  type: RoomType;
  capacity: number;
  floor: string;
  open_time: string;
  close_time: string;
  description: string;
  is_active: boolean;
  image_url?: string | null;
}

export interface CreateInvoiceInput {
  user_id: string;
  invoice_number: string;
  billing_month: string;
  issue_date: string;
  due_date: string;
  amount: number;
  description: string;
}
