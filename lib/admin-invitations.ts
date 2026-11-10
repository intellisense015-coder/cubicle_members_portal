import { readDemoValue, writeDemoValue } from "./demo-storage";

export const ADMIN_ACCESS_AREAS = ["overview", "members", "bookings", "visitors", "issues", "announcements", "invoices", "rooms", "notifications", "settings"] as const;
export type AdminAccessArea = (typeof ADMIN_ACCESS_AREAS)[number];
export type AdminAccessLevel = "none" | "view" | "edit";

export const ADMIN_ACCESS_LABELS: Record<AdminAccessArea, string> = {
  overview: "Dashboard",
  members: "Members",
  bookings: "Bookings",
  visitors: "Visitors",
  issues: "Issues & complaints",
  announcements: "Announcements",
  invoices: "Invoices",
  rooms: "Rooms",
  notifications: "Notifications",
  settings: "Admin settings",
};

export interface DemoAdminInvite {
  id: string;
  full_name: string;
  email: string;
  access: Record<AdminAccessArea, boolean>;
  permissions: Record<AdminAccessArea, AdminAccessLevel>;
  status: "pending" | "accepted";
  created_at: string;
  expires_at: string;
  password_set_at: string | null;
}

const INVITE_KEY = "admin-invite";

function inviteId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `invite-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createDemoAdminInvite(input: Pick<DemoAdminInvite, "full_name" | "email" | "access">) {
  const createdAt = new Date();
  const expiresAt = new Date(createdAt);
  expiresAt.setDate(expiresAt.getDate() + 7);
  const editableAreas: AdminAccessArea[] = ["members", "bookings", "visitors", "issues", "announcements", "invoices", "rooms", "settings"];
  const permissions = Object.fromEntries(ADMIN_ACCESS_AREAS.map((area) => [area, input.access[area] ? (editableAreas.includes(area) ? "edit" : "view") : "none"])) as Record<AdminAccessArea, AdminAccessLevel>;
  const invite: DemoAdminInvite = { id: inviteId(), full_name: input.full_name, email: input.email, access: input.access, permissions, status: "pending", created_at: createdAt.toISOString(), expires_at: expiresAt.toISOString(), password_set_at: null };
  const invites = getDemoAdminInvites();
  writeDemoValue(INVITE_KEY, [invite, ...invites]);
  return invite;
}

export function getDemoAdminInvites() {
  const stored = readDemoValue<DemoAdminInvite[] | DemoAdminInvite | null>(INVITE_KEY, null);
  const invites = Array.isArray(stored) ? stored : stored ? [stored] : [];
  return invites.map((invite) => ({ ...invite, permissions: invite.permissions ?? Object.fromEntries(ADMIN_ACCESS_AREAS.map((area) => [area, invite.access[area] ? "view" : "none"])) as Record<AdminAccessArea, AdminAccessLevel> }));
}

export function getDemoAdminInvite() {
  return getDemoAdminInvites().find((invite) => invite.status === "pending") ?? getDemoAdminInvites()[0] ?? null;
}

export function acceptDemoAdminInvite() {
  const invites = getDemoAdminInvites();
  const invite = invites.find((item) => item.status === "pending") ?? null;
  if (!invite || new Date(invite.expires_at).getTime() < Date.now()) return null;
  const accepted: DemoAdminInvite = { ...invite, status: "accepted", password_set_at: new Date().toISOString() };
  writeDemoValue(INVITE_KEY, invites.map((item) => item.id === accepted.id ? accepted : item));
  return accepted;
}

export function updateDemoAdminInvitePermissions(id: string, permissions: Record<AdminAccessArea, AdminAccessLevel>) {
  const invites = getDemoAdminInvites();
  const updated = invites.map((invite) => invite.id === id ? { ...invite, permissions, access: Object.fromEntries(ADMIN_ACCESS_AREAS.map((area) => [area, permissions[area] !== "none"])) as Record<AdminAccessArea, boolean> } : invite);
  writeDemoValue(INVITE_KEY, updated);
  return updated.find((invite) => invite.id === id) ?? null;
}
