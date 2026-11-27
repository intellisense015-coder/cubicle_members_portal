"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarClock, CircleAlert, ClipboardList, Megaphone, UsersRound, Wrench } from "lucide-react";
import { useDashboard } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { Card, EmptyState, PageHeader, SkeletonLoader } from "@/components/ui";
import { AppTable } from "@/components/ui/app-table";
import { KpiCard } from "@/components/ui/kpi-card";
import GlassFolder from "@/components/ui/glass-folder";

function formatDashboardTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).toLowerCase();
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboard();
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    const frame = requestAnimationFrame(() => setHasEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1480px] space-y-5">
        <SkeletonLoader className="h-12 w-36" />
        <SkeletonLoader className="h-20" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <SkeletonLoader key={item} className="h-36" />)}
        </div>
        <div className="grid gap-5 xl:grid-cols-[2.3fr_1fr]">
          <SkeletonLoader className="h-80" />
          <SkeletonLoader className="h-80" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return <Card><div className="flex items-center gap-3 text-red"><CircleAlert size={18} /> Could not load your dashboard. Please refresh.</div></Card>;
  }

  const upcomingBookings = [...data.upcomingBookings].sort((left, right) => new Date(left.start_at).getTime() - new Date(right.start_at).getTime());
  const next = upcomingBookings.find((booking) => ["confirmed", "pending"].includes(booking.status));
  const activityRows = upcomingBookings.map((booking) => ({
    id: booking.id,
    date: booking.start_at,
    type: "Booking" as const,
    title: booking.room?.name ?? "Meeting room",
    detail: booking.purpose + " · " + formatDashboardTime(booking.start_at) + "–" + formatDashboardTime(booking.end_at),
    href: "/my-bookings",
  }));
  const invoicePreviews = data.outstandingInvoices.slice(0, 3).map((invoice) => ({
    invoice_number: invoice.invoice_number,
    billing_month: invoice.billing_month ?? formatDate(invoice.issue_date),
    amount: invoice.amount,
    href: "/invoices",
  }));
  const latestInvoice = invoicePreviews[0];
  const revealTransition = { duration: 1.45, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <motion.div
      initial={false}
      animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto flex h-auto min-h-0 w-full max-w-[1480px] flex-col gap-3 overflow-visible sm:gap-5 lg:h-[calc(100dvh-124px)] lg:overflow-hidden"
    >
      <div className="hidden sm:block">
        <PageHeader title="Home" />
      </div>

      {data.latestAnnouncement && (
        <motion.section
          initial={false}
          animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ ...revealTransition, delay: 0.2 }}
          className="dashboard-announcement-banner rounded-3xl border border-red/15 bg-red/5 px-4 py-3 sm:px-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red/10 text-red"><Megaphone size={18} /></span>
              <h2 className="mb-0 min-w-0 truncate text-sm font-bold leading-[1.05] text-ink sm:text-base">{data.latestAnnouncement.title}</h2>
            </div>
            <Link href="/announcements" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red/10 text-red transition-transform duration-300 hover:scale-105" aria-label="View announcement"><ArrowUpRight size={16} /></Link>
          </div>
        </motion.section>
      )}

      <motion.section
        initial={false}
        animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
        transition={{ ...revealTransition, delay: 0.45 }}
        className="dashboard-kpi-grid grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <motion.div initial={false} animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ ...revealTransition, delay: 0.18 }} className="h-full"><KpiCard className="stat-card h-full" label="Visitors today" value={data.visitorsToday.length} icon={<UsersRound size={18} />} tone="brand" detail={data.visitorsToday[0]?.visitor_name ?? "No guests today"} onClick={() => window.location.assign("/visitors")} /></motion.div>
        <motion.div initial={false} animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ ...revealTransition, delay: 0.3 }} className="h-full"><KpiCard className="stat-card h-full" label="Upcoming bookings" value={data.upcomingBookings.length} icon={<CalendarClock size={18} />} detail={next?.room?.name ?? "Your calendar is clear"} onClick={() => window.location.assign("/my-bookings")} /></motion.div>
        <motion.div initial={false} animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ ...revealTransition, delay: 0.42 }} className="h-full"><KpiCard className="stat-card h-full" label="Reported issues" value={data.openIssues.length + " Open"} icon={<Wrench size={18} />} tone="warning" detail="Tap to view issue updates" onClick={() => window.location.assign("/issues")} /></motion.div>
        <motion.div initial={false} animate={hasEntered ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ ...revealTransition, delay: 0.54 }} className="h-full"><KpiCard className="stat-card h-full" label="Special requests" value="2 Pending" icon={<ClipboardList size={18} />} tone="brand" detail="Tap to view request updates" onClick={() => window.location.assign("/issues")} /></motion.div>
      </motion.section>

      <section className="grid min-h-0 items-stretch gap-3 overflow-visible sm:gap-5 xl:h-full xl:flex-1 xl:grid-rows-[minmax(0,1fr)] xl:overflow-hidden xl:grid-cols-[2.3fr_1fr]">
        <motion.div
          initial={false}
          animate={hasEntered ? { opacity: 1, x: 0 } : { opacity: 0, x: -28 }}
          transition={{ ...revealTransition, delay: 0.7 }}
          className="order-2 min-w-0 xl:order-1 xl:h-full xl:max-h-full"
        >
          <Card className="!rounded-[30px] flex min-h-0 flex-col overflow-hidden xl:h-full xl:max-h-full">
            <div className="flex shrink-0 justify-end">
              <Link href="/my-bookings" className="hidden shrink-0 text-sm font-semibold text-forest xl:block">View all bookings</Link>
            </div>

            {activityRows.length ? <>
              <div className="mt-5 hidden min-h-0 flex-1 overflow-auto quiet-scrollbar xl:block">
                <AppTable className="min-w-[760px]">
                  <thead><tr><th>Date</th><th>Type</th><th>Details</th><th className="text-right">Actions</th></tr></thead>
                  <tbody>{activityRows.map((row, index) => <motion.tr key={row.type + "-" + row.id} initial={false} animate={hasEntered ? { opacity: 1, x: 0 } : { opacity: 0, x: -14 }} transition={{ duration: 0.8, delay: 0.35 + index * 0.14, ease: [0.16, 1, 0.3, 1] }}>
                    <td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(row.date)}</span><span className="mt-0 block text-xs leading-4 text-ink">{formatDashboardTime(row.date)}</span></div></td>
                    <td><span className="inline-flex rounded-full bg-sage-pale px-2.5 py-1 text-[11px] font-bold text-forest">{row.type}</span></td>
                    <td><div className="max-w-[420px]"><p className="mb-0 truncate font-bold leading-4 text-ink">{row.title}</p><p className="mb-0 mt-0 truncate text-xs leading-4 text-muted">{row.detail}</p></div></td>
                    <td><div className="flex justify-end"><Link href={row.href} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label="View booking"><ArrowUpRight size={15} /></Link></div></td>
                  </motion.tr>)}</tbody>
                </AppTable>
              </div>
              <div className="mt-5 flex flex-col gap-3 xl:hidden">
                {activityRows.map((row, index) => <motion.div key={row.type + "-mobile-" + row.id} initial={false} animate={hasEntered ? { opacity: 1, x: 0 } : { opacity: 0, x: -14 }} transition={{ duration: 0.8, delay: 0.35 + index * 0.14, ease: [0.16, 1, 0.3, 1] }} className="flex items-center justify-between gap-3 rounded-[22px] bg-[var(--surface-soft)] p-4">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-ink">{row.title}</p>
                    <p className="mt-1 truncate text-xs text-muted">{row.detail}</p>
                  </div>
                  <Link href={row.href} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label="View booking"><ArrowUpRight size={15} /></Link>
                </motion.div>)}
              </div>
            </> : <div className="mt-5 flex min-h-0 flex-1 items-center"><EmptyState title="No upcoming bookings" body="Your room reservations will appear here once they are created." /></div>}
          </Card>
        </motion.div>

        <motion.div
          initial={false}
          animate={hasEntered ? { opacity: 1, x: 0 } : { opacity: 0, x: 28 }}
          transition={{ ...revealTransition, delay: 0.85 }}
          className="order-1 min-w-0 xl:order-2 xl:h-full xl:max-h-full"
        >
          <Card className="relative !rounded-[30px] flex min-h-[128px] flex-row items-stretch gap-2 overflow-hidden p-3 text-white sm:min-h-[340px] sm:flex-col sm:items-stretch sm:p-6 xl:h-full xl:max-h-full xl:min-h-0" style={{ backgroundColor: "#0D2B23" }}>
            <motion.div initial={false} animate={hasEntered ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -28, scale: 0.94 }} transition={{ ...revealTransition, delay: 0.68 }} className="order-2 w-[44%] shrink-0 px-0 pt-0 sm:order-1 sm:w-full sm:px-5 sm:pt-4">
              <GlassFolder invoices={invoicePreviews} width={215} fullWidth />
            </motion.div>
            <div className="order-1 flex min-w-0 flex-1 flex-col justify-between py-1 sm:order-2 sm:mt-2 sm:block sm:py-0">
              <div className="min-w-0">
                <h2 className="display text-[15px] font-bold leading-tight text-white sm:text-[24px]">Invoices</h2>
                <p className="mt-1 truncate text-[9px] text-white/70 sm:text-xs">{latestInvoice ? latestInvoice.billing_month + " · " + latestInvoice.invoice_number : "No unpaid invoices"}</p>
              </div>
              <span className="mt-3 self-start rounded-full bg-white/15 px-2 py-1 text-[8px] font-bold leading-none text-white sm:absolute sm:right-6 sm:top-6 sm:mt-0 sm:px-2.5 sm:text-[11px]">{invoicePreviews.length} Unpaid</span>
            </div>
          </Card>
        </motion.div>
      </section>
    </motion.div>
  );
}

