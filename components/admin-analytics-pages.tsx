"use client";

import { useMemo, useState } from "react";
import { BarChart3, Check, Clock3, Eye, ShieldCheck, Star, Users } from "lucide-react";
import { Card, EmptyState, KPIStatCard, PageHeader, SkeletonLoader, StatusBadge } from "@/components/ui";
import { AppTable } from "@/components/ui/app-table";
import { TableActionMenu } from "@/components/ui/table-action-menu";
import { toast } from "@/lib/toast";
import { formatDate } from "@/lib/utils";
import { useAdminAuditLogs, useAdminReviews, useAdminState, useModerateAdminReview, useUpdateMemberPortalAccess } from "@/lib/admin-queries";
import type { AdminBooking, AdminReview } from "@/lib/admin-types";

function Intro({ title, description }: { title: string; description: string }) {
  return <PageHeader title={title} description={description} />;
}

function AdminTabs({ items, active, onChange }: { items: string[]; active: string; onChange: (value: string) => void }) {
  return <div className="booking-table-tabs" role="tablist">{items.map((item) => <button key={item} type="button" role="tab" aria-selected={item === active} onClick={() => onChange(item)} className={item === active ? "is-active" : ""}>{item === "all" ? "All" : item}</button>)}</div>;
}

function hoursFor(bookings: AdminBooking[]) {
  return bookings.reduce((total, booking) => total + Math.max(0, new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime()) / 3_600_000, 0);
}

function bookingRoomName(booking: AdminBooking) { return booking.room?.name ?? "Unassigned room"; }

export function AdminUsage() {
  const { data, isLoading } = useAdminState();
  if (isLoading || !data) return <div className="space-y-5"><SkeletonLoader className="h-24" /><SkeletonLoader className="h-72" /></div>;
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const confirmed = data.bookings.filter((booking) => ["confirmed", "completed"].includes(booking.status));
  const todayBookings = confirmed.filter((booking) => booking.start_at.slice(0, 10) === today);
  const monthBookings = confirmed.filter((booking) => booking.start_at.slice(0, 7) === month);
  const grouped = data.rooms.map((room) => {
    const daily = todayBookings.filter((booking) => booking.room_id === room.id);
    const monthly = monthBookings.filter((booking) => booking.room_id === room.id);
    const operatingHours = Math.max(1, Number(room.close_time.slice(0, 2)) - Number(room.open_time.slice(0, 2)));
    return { room, daily, monthly, dailyHours: hoursFor(daily), monthlyHours: hoursFor(monthly), utilization: Math.min(100, Math.round((hoursFor(monthly) / (operatingHours * Math.max(1, new Date().getDate()))) * 100)) };
  });
  return <div>
    <Intro title="Room usage" description="Monitor daily and monthly room demand across the workspace." />
    <section className="stat-grid mb-6"><KPIStatCard label="Today’s bookings" value={todayBookings.length} detail={`${hoursFor(todayBookings).toFixed(1)} booked hours`} icon={Clock3} tone="lavender" /><KPIStatCard label="This month" value={monthBookings.length} detail={`${hoursFor(monthBookings).toFixed(1)} booked hours`} icon={BarChart3} tone="green" /><KPIStatCard label="Active rooms" value={data.rooms.filter((room) => room.is_active).length} detail={`${data.rooms.length} rooms configured`} icon={Users} tone="red" /><KPIStatCard label="Peak room" value={grouped.sort((a, b) => b.monthlyHours - a.monthlyHours)[0]?.room.name ?? "—"} detail="Highest month-to-date usage" icon={Star} tone="amber" /></section>
    <Card className="table-card app-table-card"><AppTable className="min-w-[820px]"><thead><tr><th>Room</th><th>Today</th><th>This month</th><th>Utilization</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{grouped.map(({ room, daily, monthly, dailyHours, monthlyHours, utilization }) => <tr key={room.id}><td><p className="font-bold text-ink">{room.name}</p><p className="mt-0.5 text-xs text-muted">{room.floor} · capacity {room.capacity}</p></td><td><p className="font-semibold text-ink">{daily.length} bookings</p><p className="mt-0.5 text-xs text-muted">{dailyHours.toFixed(1)} hours</p></td><td><p className="font-semibold text-ink">{monthly.length} bookings</p><p className="mt-0.5 text-xs text-muted">{monthlyHours.toFixed(1)} hours</p></td><td><div className="flex items-center gap-3"><div className="h-2 min-w-20 flex-1 rounded-full bg-sage-pale"><span className="block h-full rounded-full bg-forest" style={{ width: `${utilization}%` }} /></div><span className="text-xs font-bold text-ink">{utilization}%</span></div></td><td><StatusBadge status={room.is_active ? "Active" : "Disabled"} solid /></td><td><div className="flex justify-end"><TableActionMenu ariaLabel={`Actions for ${room.name}`} items={[{ label: "View room", icon: <Eye size={15} />, href: "/admin/rooms" }]} /></div></td></tr>)}</tbody></AppTable></Card>
  </div>;
}

function ratingBand(rating: number) { return rating <= 2 ? "Bad" : rating === 3 ? "Mid" : "Great"; }
function bandClass(band: string) { return band === "Bad" ? "bg-red/10 text-red" : band === "Mid" ? "bg-amber/15 text-amber" : "bg-forest text-white"; }

export function AdminReviews() {
  const { data = [], isLoading } = useAdminReviews();
  const { data: auditLogs = [] } = useAdminAuditLogs();
  const moderate = useModerateAdminReview();
  const unlock = useUpdateMemberPortalAccess();
  const [band, setBand] = useState("all");
  const visible = data.filter((review) => band === "all" || ratingBand(review.rating) === band);
  const count = (name: string) => data.filter((review) => ratingBand(review.rating) === name).length;
  const actOnReview = async (review: AdminReview, approved: boolean) => {
    if (approved) {
      await unlock.mutateAsync([review.user_id, "open", review.id]);
      toast.success("Review approved and portal reopened");
    } else {
      await moderate.mutateAsync([review.id, "pending", "Needs admin follow-up"]);
      toast.success("Review kept pending");
    }
  };
  return <div>
    <Intro title="Reviews" description="Review member feedback, triage sentiment, and reopen access after approval." />
    <section className="stat-grid mb-6"><KPIStatCard label="Bad" value={count("Bad")} detail="Ratings 1–2" icon={Star} tone="red" /><KPIStatCard label="Mid" value={count("Mid")} detail="Rating 3" icon={Star} tone="amber" /><KPIStatCard label="Great" value={count("Great")} detail="Ratings 4–5" icon={Star} tone="green" /><KPIStatCard label="Pending review" value={data.filter((review) => review.status === "pending").length} detail="Awaiting admin decision" icon={ShieldCheck} tone="lavender" /></section>
    <AdminTabs items={["all", "Bad", "Mid", "Great"]} active={band} onChange={setBand} />
    <Card className="table-card app-table-card mt-3">{isLoading ? <div className="space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : visible.length ? <AppTable className="min-w-[980px]"><thead><tr><th>Date</th><th>Member</th><th>Category</th><th>Review</th><th>Rating</th><th className="text-right">Actions</th></tr></thead><tbody>{visible.map((review) => { const currentBand = ratingBand(review.rating); return <tr key={review.id}><td>{formatDate(review.created_at)}</td><td><p className="font-bold text-ink">{review.profile?.full_name ?? "Member"}</p><p className="text-xs text-muted">{review.profile?.email ?? review.user_id}</p></td><td>{review.category}</td><td><p className="max-w-[320px] truncate font-bold text-ink">{review.title}</p><p className="max-w-[320px] truncate text-xs text-muted">{review.body}</p></td><td><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${bandClass(currentBand)}`}>{review.rating} / 5 · {currentBand}</span></td><td><div className="flex justify-end"><TableActionMenu ariaLabel={`Actions for ${review.title}`} items={[{ label: "View member", icon: <Eye size={15} />, href: `/admin/members/${review.user_id}` }, ...(review.status === "pending" ? [{ label: "Approve and unlock", icon: <Check size={15} />, disabled: unlock.isPending || moderate.isPending, onSelect: () => void actOnReview(review, true) }] : [])]} /></div></td></tr>; })}</tbody></AppTable> : <EmptyState title="No reviews found" body="Member reviews will appear here after they are submitted." />}</Card>
    <Card className="table-card app-table-card mt-6">{auditLogs.length ? <AppTable className="min-w-[760px]"><thead><tr><th>Time</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>{auditLogs.slice(0, 20).map((log) => <tr key={log.id}><td>{formatDate(log.created_at)}</td><td><span className="font-bold text-ink">{log.action}</span></td><td>{log.entity_type} · {log.entity_id ?? "—"}</td><td className="text-xs text-muted">{JSON.stringify(log.metadata)}</td></tr>)}</tbody></AppTable> : <p className="text-sm text-muted">No audit events yet.</p>}</Card>
  </div>;
}
