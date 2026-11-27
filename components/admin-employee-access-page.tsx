"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Check, Eye, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button, Card, EmptyState, Field, Modal, StatusBadge } from "@/components/ui";
import { AppTable } from "@/components/ui/app-table";
import { ADMIN_ACCESS_AREAS, ADMIN_ACCESS_LABELS, createDemoAdminInvite, getDemoAdminInvites, updateDemoAdminInvitePermissions, type AdminAccessArea, type AdminAccessLevel, type DemoAdminInvite } from "@/lib/admin-invitations";
import { formatDate } from "@/lib/utils";
import { demoMode } from "@/lib/config";

const areaGroups: Array<{ title: string; areas: AdminAccessArea[] }> = [
  { title: "Workspace overview", areas: ["overview"] },
  { title: "Workspace operations", areas: ["members", "rooms", "bookings", "visitors", "issues"] },
  { title: "Communication & billing", areas: ["announcements", "notifications", "invoices"] },
  { title: "Account settings", areas: ["settings"] },
];

const areaDescriptions: Record<AdminAccessArea, string> = {
  overview: "View workspace activity and KPIs",
  members: "View and manage member accounts",
  rooms: "Manage room availability and settings",
  bookings: "Review and manage room bookings",
  visitors: "View visitor arrivals and history",
  issues: "Review and update member issues",
  announcements: "Publish workspace announcements",
  notifications: "Read and manage admin notifications",
  invoices: "Create, review, and verify invoices",
  settings: "Manage workspace and employee settings",
};

const filterAreas: Array<{ label: string; areas: AdminAccessArea[] }> = [
  { label: "All access", areas: ADMIN_ACCESS_AREAS.slice() },
  ...ADMIN_ACCESS_AREAS.map((area) => ({ label: ADMIN_ACCESS_LABELS[area], areas: [area] })),
];

function emptyAccess() {
  return Object.fromEntries(ADMIN_ACCESS_AREAS.map((area) => [area, false])) as Record<AdminAccessArea, boolean>;
}

function accessSummary(employee: DemoAdminInvite) {
  const count = Object.values(employee.permissions).filter((permission) => permission !== "none").length;
  return `${count} page${count === 1 ? "" : "s"} enabled`;
}

function PermissionSwitch({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return <button type="button" role="switch" aria-checked={enabled} onClick={onChange} className={`relative h-7 w-12 rounded-full transition ${enabled ? "bg-mint" : "bg-line"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${enabled ? "right-1" : "left-1"}`} /></button>;
}

export default function AdminEmployeeAccess() {
  const [employees, setEmployees] = useState<DemoAdminInvite[]>(() => getDemoAdminInvites());
  const [filter, setFilter] = useState("All access");
  const [selected, setSelected] = useState<DemoAdminInvite | null>(null);
  const [permissions, setPermissions] = useState<Record<AdminAccessArea, AdminAccessLevel>>(() => Object.fromEntries(ADMIN_ACCESS_AREAS.map((area) => [area, "none"])) as Record<AdminAccessArea, AdminAccessLevel>);
  const [inviteOpen, setInviteOpen] = useState(false);

  const selectedFilter = filterAreas.find((item) => item.label === filter) ?? filterAreas[0];
  const visibleEmployees = employees.filter((employee) => selectedFilter.label === "All access" || selectedFilter.areas.some((area) => employee.access[area]));

  const openEmployee = (employee: DemoAdminInvite) => {
    setSelected(employee);
    setPermissions(employee.permissions);
  };

  const savePermissions = () => {
    if (!selected) return;
    const updated = updateDemoAdminInvitePermissions(selected.id, permissions);
    if (!updated) return;
    setEmployees(getDemoAdminInvites());
    setSelected(updated);
    toast.success("Employee access updated");
  };

  const inviteEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("full_name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    if (!fullName || !email.includes("@")) { toast.error("Add the employee name and a valid email address."); return; }
    if (demoMode) {
      createDemoAdminInvite({ full_name: fullName, email, access: emptyAccess() });
      setEmployees(getDemoAdminInvites());
    } else {
      const response = await fetch("/api/admin/invite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: fullName, email }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { toast.error(result.error ?? "The invitation could not be sent."); return; }
    }
    setInviteOpen(false);
    event.currentTarget.reset();
    toast.success(`Invitation sent to ${email}`);
  };

  return <div>
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="display text-[32px] font-bold leading-tight text-ink sm:text-[40px]">Employee access</h1><p className="mt-2 text-sm text-muted">Invite employees and control which admin pages they can view or edit.</p></div><Button className="room-book-button" onClick={() => setInviteOpen(true)}><UserPlus size={16} className="mr-2" />Invite employee</Button></div>
    <div className="quiet-scrollbar mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-sage-pale p-1">{filterAreas.map((item) => <button key={item.label} type="button" onClick={() => setFilter(item.label)} className={`min-h-10 shrink-0 rounded-xl px-3 text-xs font-bold transition ${filter === item.label ? "bg-forest text-white shadow-sm" : "text-muted hover:text-ink"}`}>{item.label}</button>)}</div>
    {!selected ? <Card className="table-card">{visibleEmployees.length ? <AppTable className="min-w-[820px]"><thead><tr><th>Employee</th><th>Status</th><th>Access</th><th>Invited</th><th className="text-right">Actions</th></tr></thead><tbody>{visibleEmployees.map((employee) => <tr key={employee.id} className="cursor-pointer" onClick={() => openEmployee(employee)}><td><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-pale text-forest"><ShieldCheck size={18} /></span><div><p className="font-bold text-ink">{employee.full_name}</p><p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><Mail size={12} />{employee.email}</p></div></div></td><td><StatusBadge status={employee.status === "accepted" ? "active" : "pending"} solid /></td><td><span className="font-semibold text-ink">{accessSummary(employee)}</span></td><td>{formatDate(employee.created_at)}</td><td><div className="flex justify-end"><Button variant="ghost" className="min-h-9 px-3 text-xs" onClick={(event) => { event.stopPropagation(); openEmployee(employee); }}><Eye size={14} className="mr-1" />{employee.status === "accepted" ? "View access" : "View employee"}</Button></div></td></tr>)}</tbody></AppTable> : <EmptyState title="No employees in this view" body="Invite an employee or choose another access filter." action={<Button className="room-book-button" onClick={() => setInviteOpen(true)}><UserPlus size={16} className="mr-2" />Invite employee</Button>} />}</Card> : <div><Button variant="secondary" onClick={() => setSelected(null)}><ArrowLeft size={16} className="mr-2" />Back to employees</Button><Card className="mt-5 glass-surface"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-pale text-lg font-bold text-forest">{selected.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span><div><h2 className="display text-2xl font-bold text-ink">{selected.full_name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted"><Mail size={14} />{selected.email}</p><p className="mt-1 text-xs text-muted">Invited {formatDate(selected.created_at)} · {selected.status === "accepted" ? "Onboarded" : "Invitation pending"}</p></div></div><StatusBadge status={selected.status === "accepted" ? "active" : "pending"} solid /></div></Card>{selected.status === "accepted" ? <><div className="mt-5 grid gap-4">{areaGroups.map((group) => <Card key={group.title} className="glass-surface"><h3 className="text-lg font-bold text-ink">{group.title}</h3><div className="mt-3 divide-y divide-line/60">{group.areas.map((area) => { const level = permissions[area]; return <div key={area} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-ink">{ADMIN_ACCESS_LABELS[area]}</p><p className="mt-1 text-xs text-muted">{areaDescriptions[area]}</p></div><div className="flex items-center gap-3"><select aria-label={`${ADMIN_ACCESS_LABELS[area]} permission`} value={level === "none" ? "view" : level} disabled={level === "none"} onChange={(event) => setPermissions((current) => ({ ...current, [area]: event.target.value as AdminAccessLevel }))} className="min-h-9 rounded-xl bg-white px-3 text-xs font-bold text-ink disabled:opacity-50"><option value="view">View only</option><option value="edit">Add & edit</option></select><PermissionSwitch enabled={level !== "none"} onChange={() => setPermissions((current) => ({ ...current, [area]: current[area] === "none" ? "view" : "none" }))} /></div></div>; })}</div></Card>)}</div><Button className="room-book-button mt-5 w-full sm:w-auto" onClick={savePermissions}><Check size={16} className="mr-2" />Save access changes</Button></> : <Card className="mt-5 glass-surface"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber/15 text-amber"><Mail size={17} /></span><div><h3 className="font-bold text-ink">Access controls unlock after acceptance</h3><p className="mt-1 text-sm leading-6 text-muted">The employee must accept the invitation and set a password before page access can be assigned.</p></div></div></Card>}</div>}
    <Modal open={inviteOpen} title="Invite employee" onClose={() => setInviteOpen(false)} size="md" className="employee-invite-modal announcement-modal-card admin-glass-modal"><form className="space-y-5" onSubmit={inviteEmployee}><p className="text-sm leading-6 text-muted">Send a secure invitation. Page access can be assigned after the employee accepts and completes password setup.</p><div className="space-y-4"><Field label="Employee name" name="full_name" required placeholder="e.g. Sara Ahmed" /><Field label="Work email" name="email" type="email" required placeholder="sara@company.com" /></div><Button type="submit" className="room-book-button mt-5 w-full">Send invitation</Button></form></Modal>
  </div>;
}
