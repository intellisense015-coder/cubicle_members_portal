"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Edit3, ImagePlus, Plus, Wrench } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import { issueSchema } from "@/lib/validations";
import { todayIso, formatDate } from "@/lib/utils";
import { useCreateIssue, useIssues, useUpdateIssue } from "@/lib/queries";
import { Button, Card, EmptyState, Field, KPIStatCard, Modal, PageHeader, SelectField, SkeletonLoader, StatusBadge } from "@/components/ui";
import type { Issue } from "@/lib/types";
import { AppTable } from "@/components/ui/app-table";

const PAGE_SIZE = 5;
const emptyIssue = { title: "", description: "", category: "Internet", location: "Office 7", priority: "medium" as Issue["priority"], reportedDate: todayIso() };
const priorityTone: Record<Issue["priority"], string> = { low: "bg-sage-pale text-forest", medium: "bg-amber text-white", high: "bg-red text-white", urgent: "bg-red text-white" };

export function MemberIssuesPage() {
  const { data = [], isLoading } = useIssues();
  const create = useCreateIssue();
  const update = useUpdateIssue();
  const [photo, setPhoto] = useState<string | null>(null);
  const [editing, setEditing] = useState<Issue | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [page, setPage] = useState(1);
  const form = useForm({ resolver: zodResolver(issueSchema), defaultValues: emptyIssue });

  const openIssues = data.filter((issue) => ["open", "acknowledged", "in_progress", "waiting_for_member"].includes(issue.status));
  const resolvedIssues = data.filter((issue) => ["resolved", "closed"].includes(issue.status));
  const urgentIssues = data.filter((issue) => issue.priority === "urgent");
  const pageCount = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
  const pageItems = data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount));
  }, [pageCount]);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setPhoto(null);
    form.reset({ ...emptyIssue, reportedDate: todayIso() });
  };

  const openCreate = () => {
    setEditing(null);
    form.reset({ ...emptyIssue, reportedDate: todayIso() });
    setPhoto(null);
    setFormOpen(true);
  };

  const openEdit = (issue: Issue) => {
    setEditing(issue);
    form.reset({ title: issue.title, description: issue.description, category: issue.category as typeof emptyIssue.category, location: issue.location, priority: issue.priority, reportedDate: issue.created_at.slice(0, 10) });
    setPhoto(issue.image_url);
    setFormOpen(true);
  };

  const choosePhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const submit = form.handleSubmit(async (value) => {
    const issue: Issue = { id: editing?.id ?? `issue-${Date.now()}`, user_id: editing?.user_id ?? "member-ahmed", title: value.title, description: value.description, category: value.category, location: value.location, priority: value.priority, status: editing?.status ?? "open", image_url: photo, admin_note: editing?.admin_note ?? null, assigned_to: editing?.assigned_to ?? null, created_at: editing?.created_at ?? `${value.reportedDate}T12:00:00` };
    try {
      if (editing) {
        await update.mutateAsync(issue);
        toast.success("Issue updated");
      } else {
        await create.mutateAsync(issue);
        toast.success("Issue has been sent to The Cubicle team");
      }
      closeForm();
    } catch {
      toast.error("We could not send the issue. Please try again.");
    }
  });

  return <div>
    <PageHeader title="Report an issue" action={<Button onClick={openCreate}><Plus size={17} className="mr-2" />Report issue</Button>} />

    <div className="mb-6 grid gap-4 md:grid-cols-3">
      <KPIStatCard label="Open issues" value={openIssues.length} detail="Awaiting team action" icon={Wrench} tone="amber" />
      <KPIStatCard label="Resolved issues" value={resolvedIssues.length} detail="Completed by the team" icon={Wrench} tone="green" />
      <KPIStatCard label="Urgent issues" value={urgentIssues.length} detail="Need priority attention" icon={Wrench} tone="red" />
    </div>

    <Card className="table-card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="display text-[24px] font-bold text-ink">Sent issues</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-ink">Your reports and their progress with the support team.</p>
        </div>
      </div>

      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : !data.length ? <div className="mt-6"><EmptyState title="No issues reported" body="When something needs attention, you can track it here." /></div> : <><AppTable className="mt-5 min-w-[1120px]"><thead><tr><th>Reported</th><th>Issue</th><th>Category</th><th>Location</th><th>Priority</th><th>Progress</th><th>Latest update</th><th className="text-right">Actions</th></tr></thead><tbody>{pageItems.map((issue) => <tr key={issue.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(issue.created_at)}</span><span className="mt-0 block text-xs leading-4 text-ink">{issue.created_at.slice(11, 16)}</span></div></td><td><div className="max-w-[240px]"><p className="truncate font-bold leading-4 text-ink">{issue.title}</p><p className="mt-0 truncate text-xs leading-4 text-muted">{issue.description}</p></div></td><td>{issue.category}</td><td>{issue.location}</td><td><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${priorityTone[issue.priority]}`}>{issue.priority}</span></td><td><StatusBadge status={issue.status} solid /></td><td><p className="max-w-[260px] truncate text-xs text-muted">{issue.admin_note ?? "Awaiting team update"}</p></td><td><div className="flex justify-end"><button type="button" onClick={() => openEdit(issue)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`Edit ${issue.title}`}><Edit3 size={15} /></button></div></td></tr>)}</tbody></AppTable><div className="mt-4 flex justify-end text-xs text-muted"><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))} disabled={page === 1} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button><span className="min-w-16 text-center font-semibold text-ink">Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))} disabled={page === pageCount} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button></div></div></>}
    </Card>

    <Modal open={formOpen} title={editing ? "Edit issue" : "Report an issue"} onClose={closeForm} size="lg" className="glass-modal">
      <p className="-mt-2 mb-6 text-sm leading-6 text-ink">Share the details the team needs to investigate and resolve the issue.</p>
      <form onSubmit={submit} className="space-y-4">
        {editing?.admin_note && <div className="rounded-2xl bg-sage-pale/70 p-4"><p className="text-xs font-bold uppercase tracking-[.12em] text-forest/70">Latest team update</p><p className="mt-2 text-sm leading-6 text-ink">{editing.admin_note}</p></div>}
        <div className="grid gap-4 sm:grid-cols-2"><SelectField label="Category" {...form.register("category")}><option>Internet</option><option>Electricity</option><option>Cleaning</option><option>Access</option><option>Furniture</option><option>Restroom</option><option>Other</option></SelectField><Field label="Issue title" placeholder="What needs attention?" {...form.register("title")} error={form.formState.errors.title?.message} /><Field label="Location" placeholder="Office 7" {...form.register("location")} error={form.formState.errors.location?.message} /><Field label="Reported date" type="date" {...form.register("reportedDate")} error={form.formState.errors.reportedDate?.message} /></div>
        <SelectField label="Priority" {...form.register("priority")}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></SelectField>
        <label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Description</span><textarea className="floating-input min-h-28 w-full rounded-xl px-3.5 py-3 text-sm" placeholder="Add notes about the issue" {...form.register("description")} />{form.formState.errors.description?.message && <span className="text-xs text-red">{form.formState.errors.description.message}</span>}</label>
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sage-pale/45 px-3 text-sm font-semibold text-ink"><ImagePlus size={17} />Choose from gallery <span className="font-normal text-muted">(optional)</span><input type="file" accept="image/*" className="sr-only" onChange={choosePhoto} /></label>
        {photo && <div className="flex items-center gap-3 rounded-2xl bg-sage-pale p-3 text-sm font-semibold text-forest"><img src={photo} alt="Selected issue attachment" className="h-12 w-12 rounded-xl object-cover" />Photo attached</div>}
        <div className="flex justify-end pt-2"><Button type="submit" disabled={create.isPending || update.isPending}><Wrench size={16} className="mr-2" />{create.isPending || update.isPending ? "Saving issue…" : editing ? "Save changes" : "Send issue"}</Button></div>
      </form>
    </Modal>
  </div>;
}
