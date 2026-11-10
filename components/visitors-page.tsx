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
    const visitor: Visitor = { id: editing?.id ?? `visitor-${Date.now()}`, user_id: "member-ahmed", visitor_name: value.visitorName, company: value.company || null, visit_date: value.visitDate, arrival_time: value.arrivalTime, purpose: value.purpose, phone: value.phone || null, status: editing?.status ?? "expected", notes: value.notes || null };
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
    <PageHeader title="Visitors" description="Register guests before they arrive so reception can welcome them smoothly." action={<Button onClick={openCreate}><Plus size={17} className="mr-2" />Add visitor</Button>} />

    <div className="mb-6 grid gap-4 md:grid-cols-3">
      <KPIStatCard label="Upcoming visitors" value={upcoming.length} detail="Expected or checked in" icon={CalendarDays} tone="green" />
      <KPIStatCard label="Arriving today" value={todayVisits.length} detail="Scheduled for today" icon={Clock3} tone="amber" />
      <KPIStatCard label="Checked in" value={checkedIn.length} detail="Currently at the workspace" icon={UserCheck} tone="lavender" />
    </div>

    <Card className="table-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="display text-[24px] font-bold leading-7 text-ink">{filter === "upcoming" ? "Upcoming visitors" : "Visitor history"}</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-ink">{filter === "upcoming" ? "Guests expected at the workspace soon." : "Past visits and their arrival status."}</p>
        </div>
        <div className="quiet-scrollbar flex shrink-0 gap-0.5 overflow-x-auto rounded-xl bg-sage-pale p-0.5" role="tablist" aria-label="Visitor list filter">
          <button type="button" role="tab" aria-selected={filter === "upcoming"} onClick={() => { setFilter("upcoming"); setPage(1); }} className={`min-h-8 shrink-0 rounded-lg px-3 text-xs font-bold transition ${filter === "upcoming" ? "bg-white text-forest shadow-sm" : "text-muted hover:text-ink"}`}>Upcoming</button>
          <button type="button" role="tab" aria-selected={filter === "history"} onClick={() => { setFilter("history"); setPage(1); }} className={`min-h-8 shrink-0 rounded-lg px-3 text-xs font-bold transition ${filter === "history" ? "bg-white text-forest shadow-sm" : "text-muted hover:text-ink"}`}>History</button>
        </div>
      </div>

      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : !visible.length ? <div className="mt-6"><EmptyState title={filter === "upcoming" ? "No upcoming visitors" : "No visitor history"} body="Registered guests and their visit status will appear here." /></div> : <><AppTable className="mt-5 min-w-[780px]"><thead><tr><th>Visit date</th><th>Visitor</th><th>Company</th><th>Purpose</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{pageItems.map((visitor) => <tr key={visitor.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(visitor.visit_date)}</span><span className="mt-0 block text-xs leading-4 text-ink">{formatVisitorTime(visitor.arrival_time)}</span></div></td><td><div className="flex items-center"><span className="font-bold text-ink">{visitor.visitor_name}</span></div></td><td>{visitor.company ?? "Independent"}</td><td>{visitor.purpose ?? "Visit"}</td><td><StatusBadge status={visitor.status} solid /></td><td><div className="flex justify-end gap-2"><button type="button" onClick={() => startEdit(visitor)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`Edit ${visitor.visitor_name}`}><Edit3 size={15} /></button>{visitor.status === "expected" && <button type="button" onClick={() => markVisited(visitor)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender text-lavender-ink" aria-label={`Mark ${visitor.visitor_name} as visited`}><CheckCheck size={15} /></button>}{["expected", "checked_in"].includes(visitor.status) && <button type="button" onClick={() => cancelVisitor(visitor)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-red/10 text-red" aria-label={`Cancel ${visitor.visitor_name}`}><X size={15} /></button>}</div></td></tr>)}</tbody></AppTable><div className="mt-4 flex justify-end text-xs text-muted"><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))} disabled={page === 1} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button><span className="min-w-16 text-center font-semibold text-ink">Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))} disabled={page === pageCount} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button></div></div></>}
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
