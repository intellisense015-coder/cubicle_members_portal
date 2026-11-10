"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { toast } from "@/lib/toast";
import { Activity, ArrowUpRight, Bell, CalendarDays, CalendarRange, Check, CheckCheck, Clock3, DoorOpen, Edit3, Eye, FileText, Download, Megaphone, Monitor, MoreHorizontal, Plus, Search, ShieldCheck, UserCheck, UserPlus, Users, WalletCards, Wrench, X } from "lucide-react";
import { Button, Card, Drawer, EmptyState, Field, KPIStatCard, Modal, PageHeader, SelectField, SkeletonLoader, StatusBadge } from "@/components/ui";
import { useAdminAnnouncements, useAdminBookings, useAdminInvoices, useAdminIssues, useAdminMembers, useAdminNotifications, useAdminRooms, useAdminState, useAdminVisitors, useCreateAdminAnnouncement, useCreateAdminInvoice, useCreateAdminMember, useCreateAdminRoom, useMarkAdminNotificationRead, useMarkAllAdminNotificationsRead, useToggleAdminRoom, useUpdateAdminIssue, useUpdateAdminMember, useUpdateAdminRoom, useUpdateMemberStatus, useVerifyAdminInvoice } from "@/lib/admin-queries";
import type { AdminBooking, AdminIssue, AdminMember, AdminRoom, AdminIssueStatus, AdminVisitor, CreateInvoiceInput, CreateMemberInput, CreateRoomInput, MemberAccountStatus } from "@/lib/admin-types";
import type { Announcement } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AppTable } from "@/components/ui/app-table";
import { readDemoValue, writeDemoValue } from "@/lib/demo-storage";

const today = new Date().toISOString().slice(0, 10);

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

function formatVisitorTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).toLowerCase();
}

function AdminIntro({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <><PageHeader title={title} description={description} action={action} /><div className="mb-6 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/45 px-4 py-3 text-xs text-muted backdrop-blur-xl"><ShieldCheck size={15} className="shrink-0 text-forest" /><span>Development workspace · Mock data is stored locally for this frontend demo and can be replaced by API calls later.</span></div></>;
}
function Toolbar({ children }: { children: ReactNode }) { return <div className="mb-5 flex flex-col gap-3 rounded-[22px] border border-white/75 bg-white/45 p-3 backdrop-blur-xl sm:flex-row sm:flex-wrap sm:items-center">{children}</div>; }
function SearchBox({ value, onChange, placeholder = "Search..." }: { value: string; onChange: (value: string) => void; placeholder?: string }) { return <label className="relative min-w-[230px] flex-1"><Search size={16} className="pointer-events-none absolute left-3 top-3.5 text-muted" /><input aria-label={placeholder} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="min-h-11 w-full rounded-2xl border border-line bg-white px-3.5 pl-10 text-sm text-ink placeholder:text-muted/70" /></label>; }
function Initials({ name, large = false }: { name: string; large?: boolean }) { return <span className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-sage-pale font-bold text-forest ${large ? "h-14 w-14 text-lg" : "h-9 w-9 text-xs"}`}>{name.split(" ").map((item) => item[0]).join("").slice(0, 2)}</span>; }
function EmptyTable({ title, body, action }: { title: string; body: string; action?: ReactNode }) { return <div className="p-8"><EmptyState title={title} body={body} action={action} /></div>; }
function DetailRow({ label, value }: { label: string; value: ReactNode }) { return <div className="flex items-start justify-between gap-4 border-b border-line/70 py-3 text-sm last:border-0"><span className="text-muted">{label}</span><span className="text-right font-semibold text-ink">{value}</span></div>; }
function ConfirmDialog({ open, title, body, confirmLabel, danger = false, onClose, onConfirm }: { open: boolean; title: string; body: string; confirmLabel: string; danger?: boolean; onClose: () => void; onConfirm: () => Promise<void> }) { const [busy, setBusy] = useState(false); const confirm = async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }; return <Modal open={open} title={title} onClose={onClose} size="sm"><p className="text-sm leading-6 text-muted">{body}</p><div className="mt-6 flex justify-end gap-2"><Button variant="danger" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} disabled={busy} onClick={confirm}>{busy ? "Working…" : confirmLabel}</Button></div></Modal>; }
function AdminTabs({ items, active, onChange }: { items: string[]; active: string; onChange: (value: string) => void }) { return <div className="flex flex-wrap gap-1 rounded-2xl bg-sage-pale p-1">{items.map((item) => <button key={item} onClick={() => onChange(item)} className={`min-h-10 rounded-xl px-3 text-xs font-bold transition ${item === active ? "bg-white text-forest shadow-sm" : "text-muted hover:text-ink"}`}>{item}</button>)}</div>; }

export function AdminDashboard() {
  const { data, isLoading } = useAdminState();
  if (isLoading || !data) return <div className="space-y-5"><SkeletonLoader className="h-24" /><div className="stat-grid">{[1, 2, 3, 4].map((item) => <SkeletonLoader key={item} />)}</div></div>;
  const openIssues = data.issues.filter((item) => !["resolved", "closed"].includes(item.status)); const unpaid = data.invoices.filter((item) => item.status !== "paid"); const activeMembers = data.members.filter((item) => item.membership_status === "active");
  const activityRows = [...data.bookings.map((booking) => ({ id: booking.id, date: booking.start_at, type: "Booking", title: booking.room?.name ?? "Meeting room", detail: `${booking.profile?.full_name ?? "Member"} · ${booking.purpose}`, status: booking.status, href: "/admin/bookings" })), ...data.visitors.map((visitor) => ({ id: visitor.id, date: `${visitor.visit_date}T${visitor.arrival_time}`, type: "Visitor", title: visitor.visitor_name, detail: `Visiting ${visitor.profile?.full_name ?? "member"} · ${visitor.purpose ?? "General visit"}`, status: visitor.status, href: "/admin/visitors" })), ...data.issues.map((issue) => ({ id: issue.id, date: issue.created_at, type: "Issue", title: issue.title, detail: `${issue.profile?.full_name ?? "Member"} · ${issue.category}`, status: issue.status, href: "/admin/issues" })), ...data.invoices.map((invoice) => ({ id: invoice.id, date: invoice.issue_date, type: "Invoice", title: invoice.invoice_number, detail: `${invoice.profile?.full_name ?? "Member"} · ${invoice.description}`, status: invoice.status, href: "/admin/invoices" }))].sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()).slice(0, 8);
  return <div className="space-y-6"><AdminIntro title="Workspace overview" description="A focused view of what needs attention across The Cubicle." action={<Link href="/admin/bookings"><Button><CalendarDays size={16} className="mr-2" />View bookings</Button></Link>} /><section className="stat-grid"><KPIStatCard label="Active members" value={activeMembers.length} detail="Currently enabled" icon={UserCheck} tone="green" href="/admin/members?status=active" /><KPIStatCard label="Upcoming bookings" value={data.bookings.filter((item) => ["pending", "confirmed"].includes(item.status)).length} detail="Across all rooms" icon={CalendarRange} tone="lavender" href="/admin/bookings?status=upcoming" /><KPIStatCard label="Open issues" value={openIssues.length} detail="Member support work" icon={Wrench} tone="red" href="/admin/issues" /><KPIStatCard label="Invoices to review" value={unpaid.length} detail={`${unpaid.filter((item) => item.status === "overdue").length} overdue`} icon={WalletCards} href="/admin/invoices?status=unpaid" /></section><Card className="overflow-hidden"><div><h2 className="display text-[24px] font-bold text-ink">Workspace activity</h2><p className="mt-1 text-sm text-muted">Bookings, visitors, issues, and billing activity across the workspace.</p></div>{activityRows.length ? <AppTable className="mt-5 min-w-[920px]"><thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{activityRows.map((row) => <tr key={`${row.type}-${row.id}`}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(row.date)}</span>{row.type === "Booking" && <span className="mt-0 block text-xs leading-4 text-ink">{new Date(row.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}</div></td><td><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${row.type === "Issue" ? "bg-amber/15 text-amber" : row.type === "Invoice" ? "bg-lavender text-lavender-ink" : "bg-sage-pale text-forest"}`}>{row.type}</span></td><td><div className="max-w-[440px]"><p className="truncate font-bold leading-4 text-ink">{row.title}</p><p className="mt-0 truncate text-xs leading-4 text-muted">{row.detail}</p></div></td><td><StatusBadge status={row.status} solid /></td><td><div className="flex justify-end"><Link href={row.href} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`View ${row.type.toLowerCase()} activity`}><ArrowUpRight size={15} /></Link></div></td></tr>)}</tbody></AppTable> : <div className="mt-5"><EmptyState title="No workspace activity" body="Bookings, visitors, issues, and invoices will appear here as the workspace is used." /></div>}</Card></div>;
}
function ApprovalRow({ booking }: { booking: AdminBooking }) { return <div className="flex flex-col gap-3 rounded-2xl border border-line/70 bg-white/55 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-ink">{booking.profile?.full_name} · {booking.room?.name}</p><p className="mt-1 text-xs text-muted">{formatDate(booking.start_at)} · {new Date(booking.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}–{new Date(booking.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p></div><StatusBadge status={booking.status} solid /></div>; }

export function AdminMembers() {
  const { data = [], isLoading } = useAdminMembers();
  const create = useCreateAdminMember();
  const update = useUpdateAdminMember();
  const updateStatus = useUpdateMemberStatus();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<AdminMember | null>(null);
  const [open, setOpen] = useState(false);
  const statusFilters = [
    ["all", "All members"],
    ["active", "Active"],
    ["suspended", "Suspended"],
    ["deactivated", "Deactivated"],
  ] as const;
  const visible = data.filter((member) => `${member.full_name} ${member.email} ${member.company_name ?? ""}`.toLowerCase().includes(search.toLowerCase()) && (status === "all" || member.membership_status === status));
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: CreateMemberInput = { full_name: String(form.get("full_name") ?? "").trim(), email: String(form.get("email") ?? "").trim(), phone: String(form.get("phone") ?? "").trim(), company_name: String(form.get("company_name") ?? "").trim(), join_date: String(form.get("join_date") ?? today), membership_plan: String(form.get("membership_plan") ?? "Private office"), assigned_space: String(form.get("assigned_space") ?? "Unassigned"), membership_status: String(form.get("membership_status") ?? "active") as MemberAccountStatus };
    if (!input.full_name || !input.email || !input.join_date) { toast.error("Name, email, and join date are required."); return; }
    if (editing) { await update.mutateAsync([editing.id, input]); toast.success("Member updated"); } else { await create.mutateAsync(input); toast.success("Member added"); }
    setOpen(false); setEditing(null);
  };
  return <div>
    <AdminIntro title="Members" description="Manage member accounts, assigned spaces, and membership plans." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><UserPlus size={16} className="mr-2" />Add member</Button>} />
    <Card className="table-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="display text-[24px] font-bold leading-7 text-ink">Member directory</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-ink">Accounts, workspace assignments, and membership status.</p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold text-ink/70">Status</p>
          <div className="quiet-scrollbar flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-sage-pale p-0.5" role="tablist" aria-label="Filter members by status">
            {statusFilters.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={status === value} onClick={() => setStatus(value)} className={`min-h-8 shrink-0 rounded-lg px-3 text-xs font-bold transition ${status === value ? "bg-white text-forest shadow-sm" : "text-muted hover:text-ink"}`}>{label}</button>)}
          </div>
        </div>
        <div className="flex w-full items-end gap-3 lg:max-w-[360px]"><SearchBox value={search} onChange={setSearch} placeholder="Search members" /></div>
      </div>
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : visible.length ? <AppTable className="mt-5 min-w-[900px]"><thead><tr><th>Member</th><th>Company / space</th><th>Plan</th><th>Joined</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{visible.map((member) => <tr key={member.id}><td><div className="flex items-center gap-3"><Initials name={member.full_name} /><div><p className="font-bold text-ink">{member.full_name}</p><p className="mt-0.5 text-xs text-muted">{member.email}</p></div></div></td><td><p className="font-semibold text-ink">{member.company_name ?? "Independent"}</p><p className="mt-0.5 text-xs text-muted">{member.assigned_space}</p></td><td>{member.membership_plan}</td><td>{formatDate(member.join_date)}</td><td><StatusBadge status={member.membership_status} solid /></td><td><div className="flex justify-end gap-2"><Link href={`/admin/members/${member.id}`} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`View ${member.full_name}`}><Eye size={15} /></Link><button type="button" onClick={() => { setEditing(member); setOpen(true); }} className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender text-lavender-ink" aria-label={`Edit ${member.full_name}`}><Edit3 size={15} /></button><select aria-label={`Change status for ${member.full_name}`} value={member.membership_status} onChange={async (event) => { await updateStatus.mutateAsync([member.id, event.target.value as MemberAccountStatus]); toast.success("Member status updated"); }} className="min-h-9 rounded-xl bg-sage-pale px-2 text-xs font-semibold text-forest"><option value="active">Active</option><option value="suspended">Suspended</option><option value="deactivated">Deactivated</option></select></div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title="No members found" body="Try a different search or add a new member." action={<Button onClick={() => setOpen(true)}>Add member</Button>} /></div>}
    </Card>
    <Drawer open={open} title={editing ? "Edit member" : "Add member"} description="Member records are stored in the local mock service for now." onClose={() => { setOpen(false); setEditing(null); }}><form className="space-y-4" onSubmit={save}><Field label="Full name" name="full_name" defaultValue={editing?.full_name ?? ""} required placeholder="Member name" /><Field label="Email address" name="email" type="email" defaultValue={editing?.email ?? ""} required placeholder="member@company.com" /><Field label="Phone number" name="phone" defaultValue={editing?.phone ?? ""} placeholder="+92 ..." /><Field label="Company / workspace" name="company_name" defaultValue={editing?.company_name ?? ""} placeholder="Company name" /><Field label="Join date" name="join_date" type="date" defaultValue={editing?.join_date ?? today} required /><SelectField label="Membership plan" name="membership_plan" defaultValue={editing?.membership_plan ?? "Private office"}><option>Private office</option><option>Dedicated office</option><option>Resident desk</option><option>Virtual office</option></SelectField><Field label="Assigned space" name="assigned_space" defaultValue={editing?.assigned_space ?? ""} placeholder="Office 7" /><SelectField label="Account status" name="membership_status" defaultValue={editing?.membership_status ?? "active"}><option value="active">Active</option><option value="suspended">Suspended</option><option value="deactivated">Deactivated</option></SelectField><Button className="mt-3 w-full" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : editing ? "Save changes" : "Create member"}</Button></form></Drawer>
  </div>;
}

export function AdminMemberDetail({ memberId }: { memberId: string }) {
  const { data, isLoading } = useAdminState();
  const [tab, setTab] = useState("Overview");
  if (isLoading || !data) return <SkeletonLoader className="h-80" />;
  const member = data.members.find((item) => item.id === memberId);
  if (!member) return <EmptyState title="Member not found" body="This mock member may have been removed or the link is invalid." action={<Link href="/admin/members"><Button>Back to members</Button></Link>} />;
  const bookings = data.bookings.filter((item) => item.user_id === member.id);
  const visitors = data.visitors.filter((item) => item.user_id === member.id);
  const issues = data.issues.filter((item) => item.user_id === member.id);
  const upcomingBookings = bookings.filter((item) => ["pending", "confirmed"].includes(item.status)).length;
  const openIssues = issues.filter((item) => !["resolved", "closed"].includes(item.status)).length;
  return <div>
    <AdminIntro title={member.full_name} description={`${member.company_name ?? "Independent member"} · ${member.assigned_space}`} action={<Link href="/admin/members"><Button variant="secondary">Back to members</Button></Link>} />
    <Card className="mb-6 glass-surface"><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-4"><Initials name={member.full_name} large /><div><h2 className="text-xl font-bold text-ink">{member.full_name}</h2><p className="mt-1 text-sm text-muted">{member.email} · {member.phone ?? "No phone"}</p><p className="mt-1 text-xs font-semibold text-forest">{member.membership_plan} · {member.assigned_space}</p></div></div><div className="flex flex-wrap items-center gap-2"><StatusBadge status={member.membership_status} solid /><span className="rounded-full bg-sage-pale px-3 py-1 text-xs font-bold text-forest">Private office · {member.assigned_space}</span></div></div></Card>
    <AdminTabs items={["Overview", "Information", "Bookings", "Visitors", "Issues"]} active={tab} onChange={setTab} />
    <div className="mt-5">{tab === "Overview" && <section className="stat-grid"><KPIStatCard label="Assigned office" value={member.assigned_space} detail={`${member.membership_plan} · Since ${formatDate(member.join_date)}`} icon={DoorOpen} tone="green" /><KPIStatCard label="Upcoming bookings" value={upcomingBookings} detail="Across all rooms" icon={CalendarRange} tone="lavender" /><KPIStatCard label="Open issues" value={openIssues} detail="Awaiting support" icon={Wrench} tone="red" /></section>}{tab === "Information" && <Card><DetailRow label="Full name" value={member.full_name} /><DetailRow label="Email" value={member.email} /><DetailRow label="Phone" value={member.phone ?? "—"} /><DetailRow label="Company" value={member.company_name ?? "—"} /><DetailRow label="Membership plan" value={member.membership_plan} /><DetailRow label="Member since" value={formatDate(member.join_date)} /><DetailRow label="Assigned private office" value={member.assigned_space} /></Card>}{tab === "Bookings" && <RecordList items={bookings.map((item) => ({ id: item.id, title: item.room?.name ?? "Room", meta: `${formatDate(item.start_at)} · ${item.purpose}`, status: item.status }))} empty="No bookings for this member." />}{tab === "Visitors" && <RecordList items={visitors.map((item) => ({ id: item.id, title: item.visitor_name, meta: `${formatDate(item.visit_date)} · ${item.purpose ?? "Visit"}`, status: item.status }))} empty="No visitors for this member." />}{tab === "Issues" && <RecordList items={issues.map((item) => ({ id: item.id, title: item.title, meta: `${item.category} · ${item.priority} priority`, status: item.status }))} empty="No issues for this member." />}</div>
  </div>;
}
function RecordList({ items, empty }: { items: Array<{ id: string; title: string; meta: string; status: string }>; empty: string }) { return items.length ? <Card><div className="space-y-3">{items.map((item) => <div key={item.id} className="flex flex-col gap-2 rounded-2xl border border-line/70 bg-white/55 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-ink">{item.title}</p><p className="mt-1 text-xs text-muted">{item.meta}</p></div><StatusBadge status={item.status} /></div>)}</div></Card> : <EmptyState title={empty} body="Related records will appear here when the member uses the portal." />; }

export function AdminRooms() {
  const { data = [], isLoading } = useAdminRooms();
  const create = useCreateAdminRoom();
  const update = useUpdateAdminRoom();
  const toggle = useToggleAdminRoom();
  const [editing, setEditing] = useState<AdminRoom | null>(null);
  const [open, setOpen] = useState(false);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const imageFile = form.get("image");
    const image_url = imageFile instanceof File && imageFile.size ? await fileToDataUrl(imageFile) : editing?.image_url ?? null;
    const input: CreateRoomInput = { name: String(form.get("name") ?? "").trim(), type: String(form.get("type") ?? "Huddle room") as CreateRoomInput["type"], capacity: Number(form.get("capacity") ?? 4), floor: String(form.get("floor") ?? "Ground floor"), open_time: String(form.get("open_time") ?? "09:00"), close_time: String(form.get("close_time") ?? "21:00"), description: "", is_active: form.get("is_active") === "on", image_url };
    if (!input.name || !input.capacity) { toast.error("Room name and capacity are required."); return; }
    if (editing) { await update.mutateAsync([editing.id, input]); toast.success("Room updated"); } else { await create.mutateAsync(input); toast.success("Room added"); }
    setOpen(false); setEditing(null);
  };
  const closeEditor = () => { setOpen(false); setEditing(null); };
  return <div>
    <AdminIntro title="Rooms" description="Manage the rooms that members can discover and book." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus size={16} className="mr-2" />Add room</Button>} />
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      {isLoading ? [1, 2, 3, 4].map((item) => <SkeletonLoader key={item} className="h-72" />) : data.map((room) => <motion.article key={room.id} whileHover={{ y: -2 }} className="glass-surface overflow-hidden rounded-[22px] p-2.5">
        <div className="room-image relative h-52 overflow-hidden rounded-[14px]">
          <img src={room.image_url ?? (room.type === "Huddle room" ? "/huddle-room.jpg" : "/meeting-room.jpg")} alt={`${room.name} workspace`} className="h-full w-full object-cover" loading="lazy" />
          <span className={`absolute left-3 top-3 rounded-full border border-white/30 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur-md ${room.is_active ? "bg-forest/90" : "bg-red/90"}`}>{room.is_active ? "Enabled" : "Disabled"}</span>
          <div className="room-image-caption absolute inset-x-0 bottom-0 rounded-b-[14px] px-3 pb-0.5 pt-1.5"><h2 className="mb-0 text-base font-bold leading-5 text-white">{room.name}</h2><p className="mb-0 text-[10px] leading-4 text-white/85">{room.capacity} people</p></div>
        </div>
        <div className="p-2.5"><div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold text-ink"><span className="inline-flex items-center gap-1 rounded-full bg-sage-pale px-2 py-1"><Monitor size={12} /> Display</span><span className="inline-flex items-center gap-1 rounded-full bg-sage-pale px-2 py-1"><Users size={12} /> Whiteboard</span></div><Button className="room-book-button mt-5 w-full" onClick={() => { setEditing(room); setOpen(true); }}><Edit3 size={14} />Edit</Button><Button variant="ghost" className="mt-2 w-full text-xs" onClick={async () => { await toggle.mutateAsync([room.id]); toast.success(room.is_active ? "Room disabled" : "Room enabled"); }}>{room.is_active ? "Disable" : "Enable"}</Button></div>
      </motion.article>)}
    </div>
    <Modal open={open} title={editing ? "Edit room" : "Add room"} onClose={closeEditor} size="lg" className="admin-room-modal admin-glass-modal">
      <p className="-mt-2 mb-6 text-sm leading-6 text-muted">Room changes are reflected in the shared mock data used by the member booking flow.</p>
      <form className="space-y-4" onSubmit={save}><Field label="Room name" name="name" required defaultValue={editing?.name ?? ""} placeholder="Focus room" /><SelectField label="Room type" name="type" defaultValue={editing?.type ?? "Huddle room"}><option>Huddle room</option><option>Meeting room</option></SelectField><Field label="Capacity" name="capacity" type="number" min="1" defaultValue={editing?.capacity ?? 4} required /><Field label="Floor" name="floor" defaultValue={editing?.floor ?? "Ground floor"} /><div className="grid grid-cols-2 gap-3"><Field label="Opening time" name="open_time" type="time" defaultValue={editing?.open_time ?? "09:00"} /><Field label="Closing time" name="close_time" type="time" defaultValue={editing?.close_time ?? "21:00"} /></div><label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Room image</span><input name="image" type="file" accept="image/*" className="floating-input h-auto py-2" />{editing?.image_url && <span className="mt-1 block text-xs text-muted">Current image will stay unless you choose a new one.</span>}</label><label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink"><input name="is_active" type="checkbox" defaultChecked={editing?.is_active ?? true} className="h-4 w-4 accent-forest" />Room is enabled for new bookings</label><Button type="submit" className="room-book-button mt-3 w-full" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : "Save room"}</Button></form>
    </Modal>
  </div>;
}

export function AdminBookings() {
  const { data = [], isLoading } = useAdminBookings();
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminBooking | null>(null);
  const tabStatus: Record<string, AdminBooking["status"] | undefined> = { All: undefined, Pending: "pending", Confirmed: "confirmed", Rejected: "rejected", Cancelled: "cancelled", Completed: "completed" };
  const filtered = data.filter((booking) => { const matchesTab = !tabStatus[tab] || booking.status === tabStatus[tab]; const haystack = `${booking.profile?.full_name ?? ""} ${booking.room?.name ?? ""} ${booking.purpose}`.toLowerCase(); return matchesTab && haystack.includes(search.toLowerCase()); });
  return <div>
    <AdminIntro title="Bookings" description="Monitor room reservations and their current status across the workspace." />
    <Toolbar><SearchBox value={search} onChange={setSearch} placeholder="Search member, room, or purpose" /><AdminTabs items={Object.keys(tabStatus)} active={tab} onChange={setTab} /></Toolbar>
    <Card className="table-card">
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : filtered.length ? <AppTable className="min-w-[980px]"><thead><tr>{["Booking", "Member", "Room", "Date & time", "Status", "Actions"].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{filtered.map((booking) => <tr key={booking.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{booking.id}</span><span className="mt-0 block text-xs leading-4 text-ink">{booking.purpose}</span></div></td><td><span className="font-bold text-ink">{booking.profile?.full_name ?? "Member"}</span></td><td>{booking.room?.name}</td><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(booking.start_at)}</span><span className="mt-0 block text-xs leading-4 text-ink">{new Date(booking.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}–{new Date(booking.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span></div></td><td><StatusBadge status={booking.status} solid /></td><td><div className="flex justify-end"><button type="button" onClick={() => setSelected(booking)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`View ${booking.id}`}><Eye size={15} /></button></div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title="No bookings match" body="Change the status or search filters to see more records." /></div>}
    </Card>
    <Modal open={Boolean(selected)} title={selected?.id ?? "Booking details"} onClose={() => setSelected(null)} size="md" className="admin-booking-view-modal admin-glass-modal">{selected && <div className="space-y-4"><div className="rounded-2xl bg-sage-pale/70 p-4"><div className="flex items-center gap-3"><Initials name={selected.profile?.full_name ?? "Member"} /><div><p className="font-bold text-ink">{selected.profile?.full_name ?? "Member"}</p><p className="text-xs text-muted">{selected.profile?.company_name ?? "Independent"}</p></div></div></div><div className="space-y-0"><DetailRow label="Room" value={selected.room?.name ?? "—"} /><DetailRow label="Date" value={formatDate(selected.start_at)} /><DetailRow label="Time" value={`${new Date(selected.start_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}–${new Date(selected.end_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`} /><DetailRow label="Status" value={<StatusBadge status={selected.status} solid />} /><DetailRow label="Purpose" value={selected.purpose} /><DetailRow label="Created" value={formatDate(selected.created_at)} /></div>{selected.notes && <div className="rounded-2xl bg-white/45 p-4 text-sm leading-6 text-muted"><span className="font-bold text-ink">Notes</span><p className="mt-1">{selected.notes}</p></div>}{selected.rejection_reason && <div className="rounded-2xl bg-red/10 p-4 text-sm text-red"><b>Rejection reason</b><p className="mt-1">{selected.rejection_reason}</p></div>}</div>}</Modal>
  </div>;
}

export function AdminVisitors() {
  const { data = [], isLoading } = useAdminVisitors();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("Upcoming");
  const [selected, setSelected] = useState<AdminVisitor | null>(null);
  const filtered = data.filter((visitor) => `${visitor.visitor_name} ${visitor.company ?? ""} ${visitor.profile?.full_name ?? ""}`.toLowerCase().includes(search.toLowerCase()) && (tab === "Upcoming" ? ["expected", "checked_in"].includes(visitor.status) : ["checked_out", "cancelled", "no_show"].includes(visitor.status)));
  return <div>
    <AdminIntro title="Visitors" description="Monitor upcoming arrivals and visitor history. Member updates appear here automatically." />
    <Card className="table-card">
      <div><h2 className="display text-[24px] font-bold leading-7 text-ink">Visitor log</h2><p className="mt-0.5 text-[13px] leading-5 text-ink">See who is visiting each member and the latest arrival status.</p></div>
      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="mb-2 text-xs font-bold text-ink/70">View</p><AdminTabs items={["Upcoming", "History"]} active={tab} onChange={setTab} /></div><div className="flex w-full items-end gap-3 lg:max-w-[360px]"><SearchBox value={search} onChange={setSearch} placeholder="Search visitor or member" /></div></div>
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : filtered.length ? <AppTable className="mt-5 min-w-[960px]"><thead><tr>{["Visit date", "Visitor", "Company", "Purpose", "Visiting member", "Status", "Actions"].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{filtered.map((visitor) => <tr key={visitor.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(visitor.visit_date)}</span><span className="mt-0 block text-xs leading-4 text-ink">{formatVisitorTime(visitor.arrival_time)}</span></div></td><td><span className="font-bold text-ink">{visitor.visitor_name}</span></td><td>{visitor.company ?? "Independent"}</td><td>{visitor.purpose ?? "General visit"}</td><td><span className="font-semibold text-ink">{visitor.profile?.full_name ?? "Member"}</span></td><td><StatusBadge status={visitor.status} solid /></td><td><div className="flex justify-end"><button type="button" onClick={() => setSelected(visitor)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`View ${visitor.visitor_name}`}><Eye size={15} /></button></div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title={tab === "Upcoming" ? "No upcoming visitors" : "No visitor history"} body="Member registrations and arrival updates will appear here." /></div>}
    </Card>
    <Modal open={Boolean(selected)} title={selected?.visitor_name ?? "Visitor details"} onClose={() => setSelected(null)} size="md" className="admin-booking-view-modal admin-glass-modal">{selected && <div><div className="mb-4 rounded-2xl bg-sage-pale/70 p-4"><p className="text-xs font-bold uppercase tracking-[.12em] text-forest/70">Read-only visitor record</p><p className="mt-1 text-sm text-muted">{selected.company ?? "Independent"}</p></div><DetailRow label="Visiting member" value={selected.profile?.full_name ?? "—"} /><DetailRow label="Date" value={formatDate(selected.visit_date)} /><DetailRow label="Arrival" value={formatVisitorTime(selected.arrival_time)} /><DetailRow label="Purpose" value={selected.purpose ?? "—"} /><DetailRow label="Phone" value={selected.phone ?? "—"} /><DetailRow label="Status" value={<StatusBadge status={selected.status} solid />} />{selected.notes && <div className="mt-4 rounded-2xl bg-white/45 p-4 text-sm leading-6 text-muted">{selected.notes}</div>}</div>}</Modal>
  </div>;
}

export function AdminIssues() {
  const { data = [], isLoading } = useAdminIssues();
  const update = useUpdateAdminIssue();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<AdminIssue | null>(null);
  const filtered = data.filter((issue) => `${issue.title} ${issue.category} ${issue.profile?.full_name ?? ""}`.toLowerCase().includes(search.toLowerCase()) && (status === "all" || issue.status === status));
  const saveUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    const nextStatus = String(form.get("status") ?? selected.status) as AdminIssueStatus;
    const note = String(form.get("note") ?? "").trim();
    await update.mutateAsync([selected.id, nextStatus, note]);
    toast.success("Issue update sent to the member portal");
    setSelected(null);
  };
  return <div>
    <AdminIntro title="Issues & complaints" description="Review member reports, keep an activity trail, and share progress updates." />
    <Toolbar><SearchBox value={search} onChange={setSearch} placeholder="Search issue, category, or member" /><SelectField label="Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="in_progress">In progress</option><option value="waiting_for_member">Waiting for member</option><option value="resolved">Resolved</option><option value="closed">Closed</option></SelectField></Toolbar>
    <Card className="table-card">
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : filtered.length ? <AppTable className="min-w-[1120px]"><thead><tr>{["Issue", "Member", "Category", "Location", "Priority", "Reported", "Status", "Actions"].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{filtered.map((issue) => <tr key={issue.id}><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{issue.title}</span><span className="mt-0 block max-w-[220px] truncate text-xs leading-4 text-ink">{issue.description}</span></div></td><td><span className="font-bold text-ink">{issue.profile?.full_name ?? "Member"}</span></td><td>{issue.category}</td><td>{issue.location}</td><td><StatusBadge status={issue.priority} /></td><td><span className="font-semibold text-ink">{formatDate(issue.created_at)}</span></td><td><StatusBadge status={issue.status} solid /></td><td><div className="flex justify-start"><Button className="room-book-button min-h-9 px-3 text-xs" onClick={() => setSelected(issue)}><Eye size={14} />Update</Button></div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title="No issues found" body="New member reports will appear here with their current progress." /></div>}
    </Card>
    <Modal open={Boolean(selected)} title="Issue details" onClose={() => setSelected(null)} size="lg" className="admin-issue-view-modal admin-glass-modal">
      {selected && <div className="admin-issue-modal-content space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl bg-sage-pale/65 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-[.14em] text-forest/70">Issue report</p><h3 className="mt-1 truncate text-xl font-bold text-ink">{selected.title}</h3><p className="mt-1 text-sm text-muted">Reported by {selected.profile?.full_name ?? "Member"} · {formatDate(selected.created_at)}</p></div>
          <StatusBadge status={selected.status} solid />
        </div>
        <div className="stat-grid admin-issue-summary-grid">
          <div className="stat-card kpi-card admin-issue-kpi"><span className="stat-label">Category</span><strong className="kpi-metric-number kpi-value-neutral">{selected.category}</strong></div>
          <div className="stat-card kpi-card admin-issue-kpi"><span className="stat-label">Location</span><strong className="kpi-metric-number kpi-value-neutral">{selected.location}</strong></div>
          <div className="stat-card kpi-card admin-issue-kpi"><span className="stat-label">Priority</span><div className="mt-3"><StatusBadge status={selected.priority} /></div></div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
          <section className="space-y-3"><h3 className="text-base font-bold text-ink">Issue details</h3><div className="rounded-2xl bg-white/45 p-4 text-sm leading-6 text-muted">{selected.description}</div>{selected.image_url && <img src={selected.image_url} alt="Issue attachment" className="max-h-44 w-full rounded-2xl object-cover" />}<div className="text-sm text-muted">Reported by <span className="font-semibold text-ink">{selected.profile?.full_name ?? "Member"}</span>{selected.profile?.company_name && <span> · {selected.profile.company_name}</span>}</div></section>
          <section className="min-w-0"><h3 className="text-base font-bold text-ink">Activity history</h3><div className="mt-3 space-y-2">{selected.updates.map((item) => <div key={item.id} className="relative rounded-2xl bg-white/45 p-3 pl-5"><span className="absolute -left-1.5 top-4 h-3 w-3 rounded-full bg-forest ring-4 ring-white/60" /><div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge status={item.status} solid /><span className="text-[11px] text-muted">{formatDate(item.created_at)}</span></div><p className="mt-1.5 text-sm leading-5 text-muted">{item.note}</p><p className="mt-1 text-[11px] text-muted">{item.created_by}</p></div>)}</div></section>
        </div>
        <form className="admin-glass-panel rounded-2xl p-5" onSubmit={saveUpdate}><div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"><div><h3 className="text-base font-bold text-ink">Post an update</h3><p className="mt-1 text-xs text-muted">The reporting member will see this status and note.</p></div></div><div className="mt-4 grid gap-4 sm:grid-cols-[.7fr_1.3fr]"><SelectField label="Update status" name="status" defaultValue={selected.status}><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="in_progress">In progress</option><option value="waiting_for_member">Waiting for member</option><option value="resolved">Resolved</option><option value="closed">Closed</option></SelectField><label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Member-facing update</span><textarea name="note" required placeholder="Explain what the team has done or what happens next" className="min-h-24 w-full rounded-xl bg-white px-3.5 py-3 text-sm text-ink placeholder:text-muted/70" /></label></div><Button type="submit" className="admin-glass-action mt-5 w-full" disabled={update.isPending}>{update.isPending ? "Saving update…" : "Save update"}</Button></form>
      </div>}
    </Modal>
  </div>;
}

export function AdminAnnouncements() {
  const { data = [], isLoading } = useAdminAnnouncements();
  const create = useCreateAdminAnnouncement();
  const [createOpen, setCreateOpen] = useState(false);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const body = String(form.get("body") ?? "").trim();
    const expiresAt = String(form.get("expires_at") ?? "").trim();
    if (!title || !body || !expiresAt) {
      toast.error("Add a title, announcement details, and expiry date.");
      return;
    }
    await create.mutateAsync({ title, body, category: String(form.get("category") ?? "general") as Announcement["category"], expires_at: expiresAt, is_published: true });
    toast.success("Announcement published");
    event.currentTarget.reset();
    setCreateOpen(false);
  };
  return <div>
    <AdminIntro title="Announcements" description="Publish clear updates that will flow into the member portal." action={<Button className="room-book-button" onClick={() => setCreateOpen(true)}><Megaphone size={16} className="mr-2" />Create announcement</Button>} />
    <Card className="table-card">
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : data.length ? <AppTable className="min-w-[940px]"><thead><tr><th>Announcement</th><th>Category</th><th>Published</th><th>Expires</th><th>Status</th></tr></thead><tbody>{data.map((announcement) => <tr key={announcement.id}><td><div className="max-w-[430px]"><p className="truncate font-bold leading-4 text-ink">{announcement.title}</p><p className="mt-0 truncate text-xs leading-4 text-muted">{announcement.body}</p></div></td><td><StatusBadge status={announcement.category} solid /></td><td><span className="font-semibold text-ink">{announcement.is_published ? formatDate(announcement.published_at ?? announcement.created_at) : "—"}</span></td><td><span className="font-semibold text-ink">{announcement.expires_at ? formatDate(announcement.expires_at) : "No expiry"}</span></td><td><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${announcement.is_published ? "bg-forest" : "bg-slate-600"}`}>{announcement.is_published ? "Published" : "Archived"}</span></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title="No announcements yet" body="Create the first member-facing workspace update." /></div>}
    </Card>
    <Modal open={createOpen} title="Create announcement" onClose={() => setCreateOpen(false)} size="md" className="announcement-modal-card admin-glass-modal">
      <form className="space-y-4" onSubmit={save}>
        <Field label="Title" name="title" required placeholder="Short, useful headline" />
        <SelectField label="Category" name="category" defaultValue="general"><option value="general">General</option><option value="event">Event</option><option value="emergency">Emergency</option><option value="maintenance">Maintenance</option><option value="billing">Billing</option></SelectField>
        <label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Announcement</span><textarea name="body" required className="min-h-32 w-full rounded-2xl bg-white px-3.5 py-3 text-sm text-ink placeholder:text-muted/70" placeholder="Write the member-facing announcement" /></label>
        <Field label="Expiry date" name="expires_at" type="date" required />
        <Button type="submit" className="room-book-button mt-5 w-full" disabled={create.isPending}>{create.isPending ? "Publishing…" : "Create announcement"}</Button>
      </form>
    </Modal>
  </div>;
}

export function AdminInvoices() {
  const { data = [], isLoading } = useAdminInvoices();
  const { data: members = [] } = useAdminMembers();
  const create = useCreateAdminInvoice();
  const verify = useVerifyAdminInvoice();
  const [status, setStatus] = useState("all");
  const [month, setMonth] = useState("all");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<import("@/lib/admin-types").AdminInvoice | null>(null);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const months = Array.from(new Set(data.map((item) => item.billing_month ?? "Unknown")));
  const filtered = data.filter((invoice) => (status === "all" || (status === "unpaid" ? invoice.status !== "paid" : invoice.status === status)) && (month === "all" || invoice.billing_month === month));
  const outstanding = data.filter((item) => item.status !== "paid").reduce((sum, item) => sum + item.amount, 0);
  const paid = data.filter((item) => item.status === "paid");
  const needsVerification = data.filter((item) => item.member_payment_status === "paid" && item.status !== "paid");
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: CreateInvoiceInput = { user_id: String(form.get("user_id") ?? ""), invoice_number: String(form.get("invoice_number") ?? "").trim(), billing_month: String(form.get("billing_month") ?? "").trim(), issue_date: String(form.get("issue_date") ?? today), due_date: String(form.get("due_date") ?? today), amount: Number(form.get("amount") ?? 0), description: String(form.get("description") ?? "").trim() };
    if (!input.user_id || !input.invoice_number || input.amount <= 0) { toast.error("Member, invoice number, and a valid amount are required."); return; }
    await create.mutateAsync(input);
    toast.success("Invoice assigned");
    setOpen(false);
    event.currentTarget.reset();
  };
  const verifyInvoice = async (invoice: import("@/lib/admin-types").AdminInvoice) => {
    await verify.mutateAsync([invoice.id, "Bank transfer"]);
    setActionMenu(null);
    toast.success("Payment verified");
  };
  return <div>
    <AdminIntro title="Invoices" description="Assign invoices, review payment updates, and keep the billing history accurate." action={<Button className="room-book-button" onClick={() => setOpen(true)}><Plus size={16} className="mr-2" />Add invoice</Button>} />
    <section className="stat-grid mb-6"><KPIStatCard label="Outstanding" value={formatCurrency(outstanding)} detail={`${data.filter((item) => item.status !== "paid").length} unpaid invoices`} icon={WalletCards} tone="amber" /><KPIStatCard label="Paid invoices" value={paid.length} detail="Payment history completed" icon={Check} tone="green" /><KPIStatCard label="Needs verification" value={needsVerification.length} detail="Member-marked paid" icon={ShieldCheck} tone="lavender" /><KPIStatCard label="Overdue" value={data.filter((item) => item.status === "overdue").length} detail="Require follow-up" icon={Clock3} tone="red" /></section>
    <Toolbar><SelectField label="Payment status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="issued">Issued</option><option value="overdue">Overdue</option></SelectField><SelectField label="Billing month" value={month} onChange={(event) => setMonth(event.target.value)}><option value="all">All months</option>{months.map((item) => <option key={item}>{item}</option>)}</SelectField></Toolbar>
    <Card className="table-card">
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : filtered.length ? <AppTable className="min-w-[1040px]"><thead><tr><th>Invoice</th><th>Member</th><th>Billing month</th><th>Dates</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{filtered.map((invoice) => <tr key={invoice.id}><td><div><p className="font-bold text-ink">{invoice.invoice_number}</p><p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">{invoice.description}</p></div></td><td><span className="font-semibold text-ink">{invoice.profile?.full_name ?? "Member"}</span></td><td>{invoice.billing_month ?? "—"}</td><td><span className="text-xs text-muted">Issued {formatDate(invoice.issue_date)}<br />Due {formatDate(invoice.due_date)}</span></td><td><span className="font-bold text-ink">{formatCurrency(invoice.amount)}</span></td><td><StatusBadge status={invoice.status} solid />{invoice.member_payment_status === "paid" && invoice.status !== "paid" && <span className="mt-1 block text-[10px] font-bold text-amber">Member marked paid</span>}</td><td><div className="relative flex justify-end"><button type="button" className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest" aria-label={`Invoice actions for ${invoice.invoice_number}`} aria-expanded={actionMenu === invoice.id} onClick={() => setActionMenu(actionMenu === invoice.id ? null : invoice.id)}><MoreHorizontal size={17} /></button>{actionMenu === invoice.id && <div className="absolute right-0 top-11 z-20 min-w-40 rounded-2xl bg-white p-1.5 shadow-float"><button type="button" className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-bold text-ink hover:bg-sage-pale" onClick={() => { setSelected(invoice); setActionMenu(null); }}><Eye size={14} />View details</button>{invoice.status !== "paid" && <button type="button" className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-bold text-ink hover:bg-sage-pale" onClick={() => void verifyInvoice(invoice)}><Check size={14} />Verify payment</button>}</div>}</div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title="No invoices match" body="Try another payment status or billing month." /></div>}
    </Card>
    <Modal open={open} title="Assign invoice" onClose={() => setOpen(false)} size="md" className="admin-invoice-create-modal admin-glass-modal"><form className="space-y-4" onSubmit={save}><SelectField label="Member" name="user_id" required defaultValue=""><option value="" disabled>Select a member</option>{members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}</SelectField><Field label="Invoice number" name="invoice_number" required placeholder="TC-2026-052" /><Field label="Billing month" name="billing_month" required placeholder="June 2026" /><div className="grid grid-cols-2 gap-3"><Field label="Issue date" name="issue_date" type="date" defaultValue={today} /><Field label="Due date" name="due_date" type="date" defaultValue={today} /></div><Field label="Amount" name="amount" type="number" min="1" required placeholder="45000" /><label className="block space-y-1.5"><span className="text-xs font-bold text-ink/70">Description</span><textarea name="description" className="min-h-24 w-full rounded-2xl bg-white px-3.5 py-3 text-sm text-ink" placeholder="Membership billing" /></label><Button type="submit" className="room-book-button mt-5 w-full" disabled={create.isPending}>{create.isPending ? "Assigning…" : "Save invoice"}</Button></form></Modal>
    <Modal open={Boolean(selected)} title={selected?.invoice_number ?? "Invoice details"} onClose={() => setSelected(null)} size="md" className="admin-invoice-view-modal admin-glass-modal">{selected && <div className="space-y-4"><div className="admin-glass-panel rounded-2xl p-4"><p className="text-sm text-muted">Amount</p><p className="mt-1 text-3xl font-bold text-ink">{formatCurrency(selected.amount)}</p><div className="mt-3"><StatusBadge status={selected.status} solid /></div></div><div className="space-y-0"><DetailRow label="Member" value={selected.profile?.full_name ?? "—"} /><DetailRow label="Billing month" value={selected.billing_month ?? "—"} /><DetailRow label="Issue date" value={formatDate(selected.issue_date)} /><DetailRow label="Due date" value={formatDate(selected.due_date)} /><DetailRow label="Member status" value={selected.member_payment_status ?? "pending"} /></div><Button className="admin-glass-action mt-4 w-full" onClick={() => toast.success("Invoice download prepared")}><FileText size={16} className="mr-2" />Download invoice</Button></div>}</Modal>
  </div>;
}

export function AdminNotifications() {
  const { data = [], isLoading } = useAdminNotifications();
  const markRead = useMarkAdminNotificationRead();
  const markAll = useMarkAllAdminNotificationsRead();
  const [tab, setTab] = useState("All");
  const visible = data.filter((item) => tab === "All" || (tab === "Unread" ? !item.read_at : Boolean(item.read_at)));
  const unreadCount = data.filter((item) => !item.read_at).length;
  return <div>
    <AdminIntro title="Notifications" description="Keep track of member activity and workflow events that need attention." action={<Button className="room-book-button" onClick={async () => { await markAll.mutateAsync(undefined); toast.success("All notifications marked as read"); }} disabled={!unreadCount || markAll.isPending}><CheckCheck size={16} className="mr-2" />{markAll.isPending ? "Marking…" : "Mark all as read"}</Button>} />
    <Card className="table-card">
      <div className="flex items-center justify-between gap-4"><div><h2 className="display text-[24px] font-bold leading-7 text-ink">Notification center</h2><p className="mt-0.5 text-[13px] leading-5 text-ink">Workspace updates and alerts for the admin team.</p></div><AdminTabs items={["All", "Unread", "Read"]} active={tab} onChange={setTab} /></div>
      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : visible.length ? <AppTable className="mt-5 min-w-[960px]"><thead><tr><th>Notification</th><th>Recipient</th><th>Date</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{visible.map((notification) => <tr key={notification.id}><td><div className="max-w-[480px]"><p className="truncate font-bold leading-4 text-ink">{notification.title}</p><p className="mt-0 truncate text-xs leading-4 text-muted">{notification.description}</p></div></td><td><span className="font-semibold text-ink">{notification.recipient}</span></td><td><span className="font-semibold text-ink">{formatDate(notification.created_at)}</span></td><td><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${notification.read_at ? "bg-slate-600" : "bg-forest"}`}>{notification.read_at ? "Read" : "Unread"}</span></td><td><div className="flex justify-end">{!notification.read_at ? <Button variant="ghost" className="min-h-9 px-3 text-xs" onClick={async () => { await markRead.mutateAsync(notification.id); toast.success("Notification marked as read"); }}><Check size={14} className="mr-1" />Mark read</Button> : <span className="text-xs font-semibold text-muted">Viewed</span>}</div></td></tr>)}</tbody></AppTable> : <div className="mt-6"><EmptyTable title={tab === "Unread" ? "No unread notifications" : tab === "Read" ? "No read notifications" : "You are all caught up"} body="New booking, issue, visitor, and invoice events will appear here." /></div>}
    </Card>
  </div>;
}

export function AdminSettings() {
  const [editingWorkspace, setEditingWorkspace] = useState(false);
  const [workspace, setWorkspace] = useState(() => readDemoValue("admin-settings", { company_name: "The Cubicle | Premium Co-Working", contact_email: "hello@thecubicle.pk", owner_name: "Sohail Asgher", timezone: "Asia/Karachi" }));
  const saveWorkspace = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = { company_name: String(form.get("company_name") ?? "").trim(), contact_email: String(form.get("contact_email") ?? "").trim(), owner_name: String(form.get("owner_name") ?? "").trim(), timezone: String(form.get("timezone") ?? "Asia/Karachi") };
    setWorkspace(next);
    writeDemoValue("admin-settings", next);
    setEditingWorkspace(false);
    toast.success("Workspace information saved");
  };
  const closeWorkspaceEditor = () => {
    setWorkspace(readDemoValue("admin-settings", { company_name: "The Cubicle | Premium Co-Working", contact_email: "hello@thecubicle.pk", owner_name: "Sohail Asgher", timezone: "Asia/Karachi" }));
    setEditingWorkspace(false);
  };
  return <div>
    <AdminIntro title="Admin settings" description="Manage the workspace information used across the admin portal." />
    <section className="mt-6"><Card className="glass-surface"><div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="display text-[24px] font-bold text-ink">Company details</h2><p className="mt-1 text-sm text-muted">Keep the workspace information used across the admin portal accurate.</p></div><Button type="button" className="room-book-button" onClick={() => setEditingWorkspace(true)}><Edit3 size={16} className="mr-2" />Edit details</Button></div><div className="grid gap-5 md:grid-cols-3"><DetailRow label="Company name" value={workspace.company_name} /><DetailRow label="Contact email" value={workspace.contact_email} /><DetailRow label="Owner name" value={workspace.owner_name} /><DetailRow label="Timezone" value={workspace.timezone} /></div></Card></section>
    <Modal open={editingWorkspace} title="Edit company details" onClose={closeWorkspaceEditor} size="lg" className="admin-settings-edit-modal admin-glass-modal"><form className="space-y-4" onSubmit={saveWorkspace}><p className="mb-5 text-sm leading-6 text-muted">Update the workspace details shown across the admin portal.</p><div className="grid gap-4 md:grid-cols-2"><Field label="Company name" name="company_name" value={workspace.company_name} onChange={(event) => setWorkspace((current) => ({ ...current, company_name: event.target.value }))} /><Field label="Contact email" name="contact_email" type="email" value={workspace.contact_email} onChange={(event) => setWorkspace((current) => ({ ...current, contact_email: event.target.value }))} /><Field label="Owner name" name="owner_name" value={workspace.owner_name} onChange={(event) => setWorkspace((current) => ({ ...current, owner_name: event.target.value }))} /><SelectField label="Timezone" name="timezone" value={workspace.timezone} onChange={(event) => setWorkspace((current) => ({ ...current, timezone: event.target.value }))}><option>Asia/Karachi</option><option>UTC</option></SelectField></div><div className="mt-5 flex flex-wrap justify-end gap-2"><Button type="button" variant="secondary" onClick={closeWorkspaceEditor}>Cancel</Button><Button type="submit" className="room-book-button">Save changes</Button></div></form></Modal>
  </div>;
}
