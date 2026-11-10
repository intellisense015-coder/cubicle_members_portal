"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Bell, CalendarClock, CircleAlert, Eye, UsersRound, Wrench } from "lucide-react";
import { useDashboard } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { Card, EmptyState, Modal, PageHeader, SkeletonLoader, StatusBadge } from "@/components/ui";
import { AppTable } from "@/components/ui/app-table";
import { KpiCard } from "@/components/ui/kpi-card";

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboard();
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<typeof data extends undefined ? never : NonNullable<typeof data>['latestAnnouncement']>(null);

  if (isLoading) {
    return <div className="space-y-6"><SkeletonLoader className="h-28" /><div className="stat-grid">{[1, 2, 3, 4].map((item) => <SkeletonLoader key={item} />)}</div><SkeletonLoader className="h-72" /></div>;
  }

  if (isError || !data) {
    return <Card><div className="flex items-center gap-3 text-red"><CircleAlert size={18} /> Could not load your dashboard. Please refresh.</div></Card>;
  }

  const next = data.upcomingBookings.find((booking) => ["confirmed", "pending"].includes(booking.status));
  const activityRows = [
    ...(data.latestAnnouncement ? [{
      id: data.latestAnnouncement.id,
      date: data.latestAnnouncement.published_at ?? data.latestAnnouncement.created_at,
      type: "Announcement" as const,
      title: data.latestAnnouncement.title,
      detail: data.latestAnnouncement.body,
      status: "new",
      href: "/announcements",
    }] : []),
    ...data.upcomingBookings.map((booking) => ({
      id: booking.id,
      date: booking.start_at,
      type: "Booking" as const,
      title: booking.room?.name ?? "Meeting room",
      detail: `${booking.purpose} · ${new Date(booking.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}–${new Date(booking.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
      status: booking.status,
      href: "/my-bookings",
    })),
  ];

  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }} className="space-y-6">
    <PageHeader title="Dashboard" />

    <section className="stat-grid finance-stat-grid quotation-kpi-grid dashboard-kpi-grid">
      <KpiCard className="stat-card" label="Visitors today" value={data.visitorsToday.length} icon={<UsersRound size={18} />} tone="brand" detail={data.visitorsToday[0]?.visitor_name ?? "No guests today"} onClick={() => window.location.assign("/visitors")} />
      <KpiCard className="stat-card" label="Upcoming bookings" value={data.upcomingBookings.length} icon={<CalendarClock size={18} />} detail={next?.room?.name ?? "Your calendar is clear"} onClick={() => window.location.assign("/my-bookings")} />
      <KpiCard className="stat-card" label="Open complaints" value={data.openIssues.length} icon={<Wrench size={18} />} tone="warning" detail="Tap to view issue updates" onClick={() => window.location.assign("/issues")} />
      <KpiCard className="stat-card" label="Unread announcements" value={data.unreadAnnouncements} icon={<Bell size={18} />} tone="success" detail="Unread from the Cubicle team" onClick={() => window.location.assign("/announcements")} />
    </section>

    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="display text-[24px] font-bold text-ink">Workspace activity</h2>
          <p className="mt-1 text-sm text-muted">Upcoming bookings and the latest workspace update.</p>
        </div>
        <Link href="/announcements" className="text-sm font-semibold text-forest">View announcements</Link>
      </div>

      {activityRows.length ? <AppTable className="mt-5 min-w-[760px]">
        <thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
        <tbody>{activityRows.map((row) => <tr key={`${row.type}-${row.id}`}>
          <td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(row.date)}</span>{row.type === "Booking" && <span className="mt-0 block text-xs leading-4 text-ink">{new Date(row.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}</div></td>
          <td><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${row.type === "Announcement" ? "bg-red/10 text-red" : "bg-sage-pale text-forest"}`}>{row.type}</span></td>
          <td><div className="max-w-[420px]">{row.type === "Announcement" ? <button type="button" onClick={() => setSelectedAnnouncement(data.latestAnnouncement)} className="block max-w-full text-left"><p className="mb-0 truncate font-bold leading-4 text-ink">{row.title}</p><p className="mb-0 mt-0 truncate text-xs leading-4 text-muted">{row.detail}</p></button> : <><p className="mb-0 truncate font-bold leading-4 text-ink">{row.title}</p><p className="mb-0 mt-0 truncate text-xs leading-4 text-muted">{row.detail}</p></>}</div></td>
          <td>{row.type === "Booking" ? <StatusBadge status={row.status} solid /> : <span className="inline-flex rounded-full bg-red/10 px-2.5 py-1 text-[11px] font-bold text-red">New</span>}</td>
          <td><div className="flex justify-end">{row.type === "Announcement" ? <button type="button" onClick={() => setSelectedAnnouncement(data.latestAnnouncement)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-red/10 text-red" aria-label="Read announcement"><Eye size={15} /></button> : <Link href={row.href} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label="View booking"><ArrowUpRight size={15} /></Link>}</div></td>
        </tr>)}</tbody>
      </AppTable> : <div className="mt-5"><EmptyState title="No workspace activity" body="Upcoming bookings and announcements will appear here." /></div>}
    </Card>

    <Modal open={Boolean(selectedAnnouncement)} title={selectedAnnouncement?.title ?? "Announcement"} onClose={() => setSelectedAnnouncement(null)} size="md">
      {selectedAnnouncement && <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-red/10 px-2.5 py-1 text-[11px] font-bold capitalize text-red">{selectedAnnouncement.category}</span>
          {selectedAnnouncement.is_pinned && <span className="inline-flex rounded-full bg-amber/15 px-2.5 py-1 text-[11px] font-bold text-amber">Pinned</span>}
        </div>
        <p className="text-sm leading-7 text-muted">{selectedAnnouncement.body}</p>
        <p className="text-xs text-muted">{selectedAnnouncement.published_at ? formatDate(selectedAnnouncement.published_at) : "Recently"}</p>
      </div>}
    </Modal>
  </motion.div>;
}
