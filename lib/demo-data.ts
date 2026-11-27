import type { Announcement, Booking, DashboardData, Invoice, Issue, Profile, Review, Room, Visitor, WorkingSchedule } from "./types";

export const demoProfile: Profile = { id: "member-ahmed", full_name: "Ahmed Khan", email: "ahmed@thecubicle.pk", phone: "+92 300 1234567", company_name: "Northstar Studio", avatar_url: null, role: "member", office_label: "Office 7 · 7-person" };
export const rooms: Room[] = [
  { id: "room-a", name: "Huddle Room A", floor: "Ground floor", capacity: 3, description: "Quiet room for focused conversations.", is_active: true, open_time: "09:00", close_time: "21:00", max_duration_minutes: 120 },
  { id: "room-b", name: "Huddle Room B", floor: "First floor", capacity: 4, description: "Compact room with whiteboard.", is_active: true, open_time: "09:00", close_time: "21:00", max_duration_minutes: 120 },
  { id: "room-1", name: "Meeting Room 1", floor: "Ground floor", capacity: 7, description: "Large meeting room with presentation screen.", is_active: true, open_time: "09:00", close_time: "21:00", max_duration_minutes: 180 },
  { id: "room-2", name: "Meeting Room 2", floor: "First floor", capacity: 7, description: "Flexible meeting room with natural light.", is_active: true, open_time: "09:00", close_time: "21:00", max_duration_minutes: 180 }
];
const now = new Date();
const date = now.toISOString().slice(0, 10);
export const bookings: Booking[] = [
  { id: "booking-1", room_id: "room-a", user_id: demoProfile.id, start_at: `${date}T15:00:00`, end_at: `${date}T16:00:00`, purpose: "Product planning", status: "confirmed", room: rooms[0] },
  { id: "booking-2", room_id: "room-1", user_id: demoProfile.id, start_at: `${date}T17:00:00`, end_at: `${date}T18:30:00`, purpose: "Client review", status: "confirmed", room: rooms[2] }
];
export const visitors: Visitor[] = [
  { id: "visitor-1", user_id: demoProfile.id, visitor_name: "Sara Malik", company: "Atelier Labs", visit_date: date, arrival_time: "14:00", purpose: "Client review", phone: "+92 301 5550101", status: "expected", notes: null },
  { id: "visitor-2", user_id: demoProfile.id, visitor_name: "Bilal Ahmed", company: "Foundry", visit_date: date, arrival_time: "16:00", purpose: "Partnership meeting", phone: "+92 302 5550102", status: "expected", notes: "Please call on arrival" },
  { id: "visitor-3", user_id: "member-sara", visitor_name: "Hina Raza", company: "Mosaic Labs", visit_date: date, arrival_time: "11:30", purpose: "Workshop", phone: null, status: "checked_in", notes: null }
];
export const issues: Issue[] = [{ id: "issue-1", user_id: demoProfile.id, title: "AC is not cooling", description: "The AC in Office 7 has been warm since this morning.", category: "Facilities", location: "Office 7", priority: "high", status: "in_progress", image_url: null, admin_note: "Technician assigned.", assigned_to: "admin-1", created_at: new Date().toISOString() }];
export const announcements: Announcement[] = [
  { id: "ann-1", title: "Water supply maintenance", body: "Water supply will be off today from 12:00–2:00 PM for maintenance works.", category: "emergency", is_published: true, is_pinned: true, published_at: new Date().toISOString(), created_at: new Date().toISOString() },
  { id: "ann-2", title: "April community breakfast", body: "Join the Cubicle community in the lounge this Friday at 10 AM.", category: "event", is_published: true, is_pinned: false, published_at: new Date().toISOString(), created_at: new Date().toISOString() }
];
export const invoices: Invoice[] = [
  { id: "invoice-1", user_id: demoProfile.id, invoice_number: "TC-2026-051", issue_date: "2026-05-01", due_date: "2026-05-07", amount: 45000, status: "issued", description: "May membership · Office 7", billing_month: "May 2026", line_items: [{ label: "Monthly office rent", amount: 40000 }, { label: "Electricity surcharge", amount: 3000 }, { label: "Internet and utilities", amount: 2000 }], sent_via: ["email", "whatsapp"], sent_at: "2026-05-01T08:30:00", pdf_url: null, admin_note: null, member_payment_status: "pending", member_marked_at: null, payment_proof_url: null, payment_reference: null, paid_at: null },
  { id: "invoice-2", user_id: demoProfile.id, invoice_number: "TC-2026-041", issue_date: "2026-04-01", due_date: "2026-04-07", amount: 45000, status: "paid", description: "April membership · Office 7", billing_month: "April 2026", line_items: [{ label: "Monthly office rent", amount: 40000 }, { label: "Electricity surcharge", amount: 3000 }, { label: "Internet and utilities", amount: 2000 }], sent_via: ["email"], sent_at: "2026-04-01T09:00:00", pdf_url: null, admin_note: null, member_payment_status: "paid", member_marked_at: "2026-04-08T10:30:00", payment_proof_url: null, payment_reference: "TC-PAY-041", paid_at: "2026-04-08T10:30:00" }
];
export const reviews: Review[] = [
  { id: "review-1", user_id: demoProfile.id, rating: 5, title: "A great place to work", body: "The workspace team is responsive and the meeting rooms are always ready for client meetings.", category: "Workspace experience", status: "published", created_at: "2026-05-12T10:00:00" }
];
export const schedule: WorkingSchedule = { id: "schedule-1", user_id: demoProfile.id, arrival_time: "09:00", departure_time: "21:00", effective_from: "2026-01-05", active_weekdays: [1, 2, 3, 4, 5, 6] };
export const demoDashboard = (): DashboardData => {
  const dashboardRooms = rooms.map((room) => {
    const roomBookings = bookings.filter((booking) => room.id === booking.room_id && ["pending", "confirmed"].includes(booking.status));
    const bookedHours = roomBookings.reduce((total, booking) => total + (new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime()) / 3_600_000, 0);
    const operatingHours = Number(room.close_time.slice(0, 2)) - Number(room.open_time.slice(0, 2));
    return {
      ...room,
      available: !roomBookings.some((booking) => new Date(booking.start_at).getTime() <= Date.now() && new Date(booking.end_at).getTime() > Date.now()),
      booked_until: roomBookings[0] ? new Date(roomBookings[0].end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : undefined,
      booked_slots: roomBookings.length,
      available_slots: Math.max(Math.floor(operatingHours - bookedHours), 0)
    };
  });
  return { upcomingBookings: bookings.filter((booking) => booking.status === "confirmed" || booking.status === "pending"), openIssues: issues.filter((issue) => !["resolved", "closed"].includes(issue.status)), visitorsToday: visitors.filter((visitor) => visitor.user_id === demoProfile.id), unreadAnnouncements: 1, outstandingInvoices: invoices.filter((invoice) => ["issued", "overdue", "pending_verification"].includes(invoice.status)), rooms: dashboardRooms, latestAnnouncement: announcements[0], workingSchedule: schedule };
};
