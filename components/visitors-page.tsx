"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CheckCheck, ChevronLeft, ChevronRight, Clock3, Edit3, Plus, UserCheck, Users, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import { visitorSchema } from "@/lib/validations";
import { todayIso, formatDate } from "@/lib/utils";
import { useCancelVisitor, useCreateVisitor, useUpdateVisitor, useVisitors } from "@/lib/queries";
import { Button, Card, EmptyState, Field, KPIStatCard, Modal, PageHeader, SkeletonLoader, StatusBadge } from "@/components/ui";
import type { Visitor } from "@/lib/types";
import { AppTable } from "@/components/ui/app-table";
import { TableActionMenu } from "@/components/ui/table-action-menu";

const emptyVisitor = { visitorName: "", company: "", visitDate: todayIso(), arrivalTime: "14:00", purpose: "", phone: "", notes: "" };
const PAGE_SIZE = 5;

function formatVisitorTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).toLowerCase();
}

export function MemberVisitorsPage() {
  const { data = [], isLoading } = useVisitors();
  const create = useCreateVisitor();
  const update = useUpdateVisitor();
  const cancel = useCancelVisitor();
  const [editing, setEditing] = useState<Visitor | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [filter, setFilter] = useState<"upcoming" | "history">("upcoming");
  const [page, setPage] = useState(1);
  const [isScrolling, setIsScrolling] = useState(false);
  const form = useForm({ resolver: zodResolver(visitorSchema), defaultValues: emptyVisitor });

  const upcoming = data.filter((visitor) => ["expected", "checked_in"].includes(visitor.status));
  const history = data.filter((visitor) => ["checked_out", "cancelled", "no_show"].includes(visitor.status));
  const visible = filter === "upcoming" ? upcoming : history;
  const checkedIn = data.filter((visitor) => visitor.status === "checked_in");
  const todayVisits = data.filter((visitor) => visitor.visit_date === todayIso() && visitor.status !== "cancelled");
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount));
  }, [pageCount]);

  useEffect(() => {
    let settleTimer: number | undefined;
    const handleScroll = () => {
      setIsScrolling(true);
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => setIsScrolling(false), 220);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, []);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    form.reset({ ...emptyVisitor, visitDate: todayIso() });
  };

  const openCreate = () => {
    setEditing(null);
    form.reset({ ...emptyVisitor, visitDate: todayIso() });
    setFormOpen(true);
  };

  const submit = form.handleSubmit(async (value) => {
    if (!value.purpose?.trim()) {
      form.setError("purpose", { message: "Add a reason for the visit" });
      return;
    }
    const clientRequestId = editing?.client_request_id ?? crypto.randomUUID();
    const visitor: Visitor = { id: editing?.id ?? clientRequestId, client_request_id: clientRequestId, user_id: "", visitor_name: value.visitorName, company: value.company || null, visit_date: value.visitDate, arrival_time: value.arrivalTime, purpose: value.purpose, phone: value.phone || null, status: editing?.status ?? "expected", notes: value.notes || null };
    if (editing) await update.mutateAsync(visitor);
    else await create.mutateAsync(visitor);
    toast.success(editing ? "Visitor updated" : "Visitor registered");
    closeForm();
  });

  const startEdit = (visitor: Visitor) => {
    setEditing(visitor);
    form.reset({ visitorName: visitor.visitor_name, company: visitor.company ?? "", visitDate: visitor.visit_date, arrivalTime: visitor.arrival_time, purpose: visitor.purpose ?? "", phone: visitor.phone ?? "", notes: visitor.notes ?? "" });
    setFormOpen(true);
  };

  const cancelVisitor = async (visitor: Visitor) => {
    await cancel.mutateAsync(visitor.id);
    toast.success(`${visitor.visitor_name} was cancelled`);
  };

  const markVisited = async (visitor: Visitor) => {
    await update.mutateAsync({ ...visitor, status: "checked_in" });
    toast.success(`${visitor.visitor_name} marked as visited`);
  };

  return <div>
    <PageHeader title="Visitors" description="Register guests before they arrive so reception can welcome them smoothly." />
    <Button className={`booking-page-book-button${isScrolling ? " is-scrolling" : ""}`} style={{ position: "fixed", inset: "auto 24px 24px auto", zIndex: 100 }} onClick={openCreate} aria-label="Add visitor" leftIcon={<Plus size={18} strokeWidth={2.5} />}><span className="sr-only">Add visitor</span></Button>

    <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <KPIStatCard label="Upcoming visitors" value={upcoming.length} detail="Expected or checked in" icon={CalendarDays} tone="green" />
      <KPIStatCard label="Arriving today" value={todayVisits.length} detail="Scheduled for today" icon={Clock3} tone="amber" />
      <KPIStatCard label="Checked in" value={checkedIn.length} detail="Currently at the workspace" icon={UserCheck} tone="lavender" />
    </div>

    <div className="booking-table-tabs" role="group" aria-label="Visitor view">
      <button type="button" onClick={() => { setFilter("upcoming"); setPage(1); }} className={filter === "upcoming" ? "is-active" : ""}>Upcoming ({upcoming.length})</button>
      <button type="button" onClick={() => { setFilter("history"); setPage(1); }} className={filter === "history" ? "is-active" : ""}>History ({history.length})</button>
    </div>

    <Card className="table-card app-table-card">

      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : !visible.length ? <div className="mt-6"><EmptyState title={filter === "upcoming" ? "No upcoming visitors" : "No visitor history"} body="Registered guests and their visit status will appear here." /></div> : <><div className="portal-desktop-table"><AppTable className="min-w-[780px]"><thead><tr><th>Visit date</th><th>Visitor</th><th>Company</th><th>Purpose</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{pageItems.map((visitor) => <tr key={visitor.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(visitor.visit_date)}</span><span className="mt-0 block text-xs leading-4 text-ink">{formatVisitorTime(visitor.arrival_time)}</span></div></td><td><div className="flex items-center"><span className="font-bold text-ink">{visitor.visitor_name}</span></div></td><td>{visitor.company ?? "Independent"}</td><td>{visitor.purpose ?? "Visit"}</td><td><StatusBadge status={visitor.status} solid /></td><td><div className="flex justify-end"><TableActionMenu ariaLabel={`Actions for ${visitor.visitor_name}`} items={[{ label: "Edit visitor", icon: <Edit3 size={15} />, onSelect: () => startEdit(visitor) }, ...(visitor.status === "expected" ? [{ label: "Check in visitor", icon: <CheckCheck size={15} />, onSelect: () => markVisited(visitor) }] : []), ...(["expected", "checked_in"].includes(visitor.status) ? [{ label: "Cancel visitor", icon: <X size={15} />, destructive: true, onSelect: () => cancelVisitor(visitor) }] : [])]} /></div></td></tr>)}</tbody></AppTable></div><div className="portal-mobile-records mt-5">{pageItems.map((visitor) => <article key={visitor.id} className="portal-mobile-record-card"><div className="portal-mobile-record-card__top"><div className="min-w-0"><p className="portal-mobile-record-card__title">{visitor.visitor_name}</p><p className="portal-mobile-record-card__muted">{visitor.company ?? "Independent"}</p></div><StatusBadge status={visitor.status} solid /></div><div className="portal-mobile-record-card__meta"><span>{formatDate(visitor.visit_date)}</span><span>·</span><span>{formatVisitorTime(visitor.arrival_time)}</span><span>·</span><span>{visitor.purpose ?? "Visit"}</span></div><div className="portal-mobile-record-card__actions"><TableActionMenu ariaLabel={`Actions for ${visitor.visitor_name}`} items={[{ label: "Edit visitor", icon: <Edit3 size={15} />, onSelect: () => startEdit(visitor) }, ...(visitor.status === "expected" ? [{ label: "Check in visitor", icon: <CheckCheck size={15} />, onSelect: () => markVisited(visitor) }] : []), ...(["expected", "checked_in"].includes(visitor.status) ? [{ label: "Cancel visitor", icon: <X size={15} />, destructive: true, onSelect: () => cancelVisitor(visitor) }] : [])]} /></div></article>)}</div><div className="mt-4 flex justify-end text-xs text-muted"><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))} disabled={page === 1} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button><span className="min-w-16 text-center font-semibold text-ink">Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))} disabled={page === pageCount} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button></div></div></>}
    </Card>

    <Modal open={formOpen} title={editing ? "Edit visitor" : "Add visitor"} onClose={closeForm} size="lg" className="glass-modal">
      <p className="-mt-2 mb-6 text-sm leading-6 text-muted">Add the details reception needs to welcome your guest smoothly.</p>
      <form id="visitor-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Visitor name" placeholder="Full name" {...form.register("visitorName")} error={form.formState.errors.visitorName?.message} /><Field label="Company" placeholder="Optional" {...form.register("company")} /><Field label="Visit date" type="date" min={todayIso()} {...form.register("visitDate")} /><Field label="Arrival time" type="time" {...form.register("arrivalTime")} /></div>
        <Field label="Purpose" placeholder="e.g. Client meeting" {...form.register("purpose")} error={form.formState.errors.purpose?.message} />
        <Field label="Phone number" placeholder="+92 300 0000000" {...form.register("phone")} />
        <label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Notes</span><textarea className="floating-input min-h-24 w-full rounded-xl px-3.5 py-3 text-sm" placeholder="Anything reception should know?" {...form.register("notes")} /></label>
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end"><Button type="button" variant="danger" onClick={closeForm}>Cancel</Button><Button type="submit" disabled={create.isPending || update.isPending}><Users size={16} className="mr-2" />{editing ? "Save visitor" : "Register visitor"}</Button></div>
      </form>
    </Modal>
  </div>;
}
