"use client";

import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Building2, CalendarDays, ClipboardList, FileText, Home, Megaphone, Settings2, ShieldCheck, Star, UserRound, Users, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { clearDemoAdminSession, clearDemoSession } from "@/lib/demo-auth";
import { demoMode } from "@/lib/config";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/queries";
import { OsHeader } from "@/components/os/header";
import { OsSidebar, type NavGroupItem, type NavSubItem } from "@/components/os/sidebar";
import { AnimatePresence, motion } from "framer-motion";

const memberSections = [{ label: "Home", href: "/dashboard", icon: Home }, { label: "Bookings", href: "/my-bookings", icon: ClipboardList }, { label: "Community", items: [{ href: "/visitors", label: "Visitors", icon: Users, badge: "2" }, { href: "/issues", label: "Report issue", icon: Wrench }, { href: "/announcements", label: "Announcements", icon: Megaphone, badge: "1" }, { href: "/invoices", label: "Invoices", icon: FileText }, { href: "/reviews", label: "Reviews", icon: Star }] }];
const adminSections = [{ label: "Operations", items: [{ href: "/admin/dashboard", label: "Overview", icon: Home }, { href: "/admin/usage", label: "Room usage", icon: BarChart3 }, { href: "/admin/members", label: "Members", icon: UserRound }, { href: "/admin/rooms", label: "Rooms", icon: Building2 }, { href: "/admin/bookings", label: "Bookings", icon: CalendarDays }, { href: "/admin/visitors", label: "Visitors", icon: Users }, { href: "/admin/issues", label: "Issues & complaints", icon: Wrench }] }, { label: "Communication", items: [{ href: "/admin/announcements", label: "Announcements", icon: Megaphone }, { href: "/admin/reviews", label: "Reviews", icon: Star }] }, { label: "Account", items: [{ href: "/admin/employee-access", label: "Employee access", icon: ShieldCheck }, { href: "/admin/settings", label: "Admin settings", icon: Settings2 }] }];
type Section = { label: string; href?: string; icon?: React.ElementType; items?: Array<{ href: string; label: string; icon: React.ElementType; badge?: string }> };

export function PortalShell({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const sections = (admin ? adminSections : memberSections) as Section[];
  const name = profile?.full_name ?? (admin ? "The Cubicle Admin" : "Member");

  useEffect(() => {
    setPendingPath(null);
  }, [path]);

  const navigate = (href: string) => {
    if (!href || href === path) return;
    setPendingPath(href);
    router.push(href);
  };

  const signOut = async () => {
    if (demoMode) {
      if (admin) clearDemoAdminSession();
      else clearDemoSession();
    } else {
      await createClient().auth.signOut();
    }
    if (admin) await fetch("/api/admin/pin", { method: "DELETE" }).catch(() => undefined);
    // Do not allow a later session in the same browser tab to read cached
    // records from the account that just signed out.
    queryClient.clear();
    window.location.replace(admin ? "/admin/login" : "/login");
  };

  const sidebarGroups: NavGroupItem[] = sections.map((section) => ({
    label: section.label,
    href: section.href,
    icon: (section.icon ?? section.items?.[0]?.icon) as NavGroupItem["icon"],
    items: section.items?.map(({ href, label, icon }): NavSubItem => ({
      href,
      label,
      icon: icon as NavSubItem["icon"],
    })),
  }));

  return <div className="min-h-screen">
    {pendingPath && <div className="portal-navigation-progress" role="status" aria-label="Loading page" />}
    {admin && <OsSidebar
      groups={sidebarGroups}
      currentPath={path}
      onNavigate={navigate}
      mobileOpen={mobileOpen}
      onMobileOpenChange={setMobileOpen}
      onCollapsedChange={setCollapsed}
      userName={name}
      userRole="Administrator"
      appName="The Cubicle"
      onSignOut={signOut}
    />}
    <main className={cn("min-h-screen pb-8 transition-all lg:pb-0", !admin && "member-portal-main", admin && (collapsed ? "lg:pl-[84px]" : "lg:pl-[244px]"))}>
      <OsHeader
        userName={name}
        userRole={admin ? "Administrator" : "Member"}
        pageTitle={admin ? "Overview" : "Home"}
        onOpenMobileMenu={admin ? () => setMobileOpen(true) : undefined}
        pendingHref={pendingPath}
        onNavigate={navigate}
        onSignOut={signOut}
      />
      <div className="page-transition-host">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div key={path} initial={{ opacity: 0, left: 18 }} animate={{ opacity: 1, left: 0 }} exit={{ opacity: 0, left: -18 }} transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }} className={cn("page-transition relative mx-auto w-full max-w-[1900px] px-4 py-7 sm:px-7 lg:px-9", path !== "/dashboard" && "page-transition-enhanced")}>{children}</motion.div>
        </AnimatePresence>
      </div>
    </main>
  </div>;
}
