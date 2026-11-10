"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, CalendarDays, ClipboardList, FileText, Home, Megaphone, Settings2, ShieldCheck, UserRound, Users, Wrench } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { clearDemoAdminSession, clearDemoSession } from "@/lib/demo-auth";
import { useProfile } from "@/lib/queries";
import { OsHeader } from "@/components/os/header";
import { OsSidebar, type NavGroupItem, type NavSubItem } from "@/components/os/sidebar";
import { AnimatePresence, motion } from "framer-motion";

const memberSections = [{ label: "Workspace", items: [{ href: "/dashboard", label: "Dashboard", icon: Home }, { href: "/bookings", label: "Book a room", icon: CalendarDays }, { href: "/my-bookings", label: "My bookings", icon: ClipboardList }] }, { label: "Community", items: [{ href: "/visitors", label: "Visitors", icon: Users, badge: "2" }, { href: "/issues", label: "Report issue", icon: Wrench }, { href: "/announcements", label: "Announcements", icon: Megaphone, badge: "1" }, { href: "/invoices", label: "Invoices", icon: FileText }] }, { label: "Account", items: [{ href: "/profile", label: "Profile", icon: UserRound }] }];
const adminSections = [{ label: "Operations", items: [{ href: "/admin/dashboard", label: "Overview", icon: Home }, { href: "/admin/members", label: "Members", icon: UserRound }, { href: "/admin/rooms", label: "Rooms", icon: Building2 }, { href: "/admin/bookings", label: "Bookings", icon: CalendarDays }, { href: "/admin/visitors", label: "Visitors", icon: Users }, { href: "/admin/issues", label: "Issues & complaints", icon: Wrench }] }, { label: "Communication", items: [{ href: "/admin/announcements", label: "Announcements", icon: Megaphone }, { href: "/admin/notifications", label: "Notifications", icon: Bell }, { href: "/admin/invoices", label: "Invoices", icon: FileText }] }, { label: "Account", items: [{ href: "/admin/employee-access", label: "Employee access", icon: ShieldCheck }, { href: "/admin/settings", label: "Admin settings", icon: Settings2 }] }];
const memberBottomNav = [{ href: "/dashboard", label: "Home", icon: Home }, { href: "/bookings", label: "Book", icon: CalendarDays }, { href: "/my-bookings", label: "Bookings", icon: ClipboardList }, { href: "/visitors", label: "Visitors", icon: Users }, { href: "/profile", label: "Profile", icon: UserRound }];
const adminBottomNav = [{ href: "/admin/dashboard", label: "Home", icon: Home }, { href: "/admin/members", label: "Members", icon: Users }, { href: "/admin/bookings", label: "Bookings", icon: CalendarDays }, { href: "/admin/issues", label: "Issues", icon: Wrench }, { href: "/admin/settings", label: "Settings", icon: Settings2 }];
type Section = { label: string; items: Array<{ href: string; label: string; icon: React.ElementType; badge?: string }> };

export function PortalShell({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const path = usePathname();
  const { data: profile } = useProfile();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sections = (admin ? adminSections : memberSections) as Section[];
  const bottomNav = admin ? adminBottomNav : memberBottomNav;
  const name = profile?.full_name ?? (admin ? "The Cubicle Admin" : "Ahmed Khan");

  const signOut = () => {
    if (admin) clearDemoAdminSession();
    else clearDemoSession();
    window.location.replace(admin ? "/admin/login" : "/login");
  };

  const sidebarGroups: NavGroupItem[] = sections.map((section) => ({
    label: section.label,
    icon: section.items[0]?.icon as NavGroupItem["icon"],
    items: section.items.map(({ href, label, icon }): NavSubItem => ({
      href,
      label,
      icon: icon as NavSubItem["icon"],
    })),
  }));

  return <div className="min-h-screen">
    <OsSidebar
      groups={sidebarGroups}
      currentPath={path}
      mobileOpen={mobileOpen}
      onMobileOpenChange={setMobileOpen}
      onCollapsedChange={setCollapsed}
      userName={name}
      userRole={admin ? "Administrator" : "Member"}
      appName="The Cubicle"
      onSignOut={signOut}
    />
    <main className={cn("min-h-screen pb-24 transition-all lg:pb-0", collapsed ? "lg:pl-[84px]" : "lg:pl-[244px]")}>
      <OsHeader
        userName={name}
        userRole={admin ? "Administrator" : "Member"}
        pageTitle="Dashboard"
        onOpenMobileMenu={() => setMobileOpen(true)}
        onNavigate={(href) => window.location.assign(href)}
        onSignOut={signOut}
      />
      <div className="page-transition-host">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div key={path} initial={{ opacity: 0, left: 18 }} animate={{ opacity: 1, left: 0 }} exit={{ opacity: 0, left: -18 }} transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }} className="page-transition relative mx-auto w-full max-w-[1900px] px-4 py-7 sm:px-7 lg:px-9">{children}</motion.div>
        </AnimatePresence>
      </div>
    </main>
    <nav className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-[20px] border border-line bg-[rgb(var(--surface-solid)/.94)] p-2 shadow-float backdrop-blur lg:hidden">{bottomNav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={cn("flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold text-muted", path === href && "bg-sage-pale text-forest")}><Icon size={17} />{label}</Link>)}</nav>
  </div>;
}
