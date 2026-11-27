"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  Search,
  Bell,
  ClipboardList,
  ChevronRight,
  UserRound,
  Settings2,
  LogOut,
  X,
  Menu,
  CalendarDays,
  Users,
  ReceiptText,
  LayoutDashboard,
  Building2,
  DoorOpen,
  FileText,
  Megaphone,
  Star,
  ShieldCheck,
  Wrench,
  Home,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { LiquidToggle, NimbusToggleIcons } from "@/components/nimbus/liquid-toggle";
import { LiquidNavbar, type LiquidNavItem } from "@/components/os/nimbus-liquid-navbar";

// ==========================================
// Types
// ==========================================
export interface HeaderNotification {
  id: string;
  title: string;
  detail: string;
  count: number;
  tone: "danger" | "warning" | "brand";
  href?: string;
}

export interface OsHeaderProps {
  userName?: string;
  userRole?: string;
  pageTitle?: string;
  onOpenMobileMenu?: () => void;
  onNavigate?: (href: string) => void;
  onSignOut?: () => void;
  pendingHref?: string | null;
}

type OpenDropdown = "notifications" | "profile" | null;

// ==========================================
// Default Mock Data
// ==========================================
type SearchAudience = "member" | "admin";
type SearchModule = {
  label: string;
  href: string;
  category: string;
  icon: LucideIcon;
  audience: SearchAudience;
  keywords?: string;
};

const SEARCH_MODULES: SearchModule[] = [
  { label: "Home", href: "/dashboard", category: "Member portal", icon: LayoutDashboard, audience: "member", keywords: "home dashboard overview" },
  { label: "Bookings", href: "/my-bookings", category: "Workspace", icon: ClipboardList, audience: "member", keywords: "reserve meeting room reservations calendar" },
  { label: "Visitors", href: "/visitors", category: "Community", icon: Users, audience: "member", keywords: "guests reception" },
  { label: "Report an issue", href: "/issues", category: "Community", icon: Wrench, audience: "member", keywords: "support complaint maintenance" },
  { label: "Announcements", href: "/announcements", category: "Community", icon: Megaphone, audience: "member", keywords: "news updates" },
  { label: "Invoices", href: "/invoices", category: "Billing", icon: ReceiptText, audience: "member", keywords: "payments billing" },
  { label: "Reviews", href: "/reviews", category: "Community", icon: Star, audience: "member", keywords: "feedback rating experience" },
  { label: "Profile", href: "/profile", category: "Account", icon: UserRound, audience: "member", keywords: "account personal details" },
  { label: "Overview", href: "/admin/dashboard", category: "Admin operations", icon: LayoutDashboard, audience: "admin", keywords: "admin dashboard home" },
  { label: "Members", href: "/admin/members", category: "Admin operations", icon: Users, audience: "admin", keywords: "member directory accounts" },
  { label: "Rooms", href: "/admin/rooms", category: "Admin operations", icon: Building2, audience: "admin", keywords: "meeting spaces inventory" },
  { label: "Bookings", href: "/admin/bookings", category: "Admin operations", icon: CalendarDays, audience: "admin", keywords: "reservations approvals calendar" },
  { label: "Visitors", href: "/admin/visitors", category: "Admin operations", icon: Users, audience: "admin", keywords: "guests reception" },
  { label: "Issues & complaints", href: "/admin/issues", category: "Admin operations", icon: Wrench, audience: "admin", keywords: "support maintenance" },
  { label: "Announcements", href: "/admin/announcements", category: "Communication", icon: Megaphone, audience: "admin", keywords: "news updates" },
  { label: "Admin settings", href: "/admin/settings", category: "Account", icon: Settings2, audience: "admin", keywords: "configuration preferences" },
];

const DEFAULT_NOTIFICATIONS: HeaderNotification[] = [
  { id: "n-1", title: "Overdue Invoices", detail: "3 accounts require payment follow-up", count: 3, tone: "danger", href: "/invoices" },
  { id: "n-2", title: "Pending Approvals", detail: "2 discount requests awaiting review", count: 2, tone: "warning", href: "/approvals" },
  { id: "n-3", title: "Visits Today", detail: "4 scheduled walk-ins arriving today", count: 4, tone: "brand", href: "/visits" },
];

type MemberNavItem = LiquidNavItem & { route: string };

const memberNavIcon = (Icon: LucideIcon) => <Icon size={18} strokeWidth={1.8} aria-hidden="true" />;

const MEMBER_NAV_ITEMS: MemberNavItem[] = [
  { label: "Home", route: "/dashboard", icon: memberNavIcon(Home), fx: "glow" },
  { label: "Bookings", route: "/my-bookings", icon: memberNavIcon(CalendarDays), fx: "spin" },
  { label: "Visitors", route: "/visitors", icon: memberNavIcon(Users), fx: "wave" },
  { label: "Report issue", route: "/issues", icon: memberNavIcon(Wrench), fx: "pop" },
  { label: "Announcements", route: "/announcements", icon: memberNavIcon(Megaphone), fx: "pop" },
  { label: "Invoices", route: "/invoices", icon: memberNavIcon(ReceiptText), fx: "pop" },
  { label: "Reviews", route: "/reviews", icon: memberNavIcon(Star), fx: "pop" },
];

export function OsHeader({
  userName = "Admin User",
  userRole = "Operations",
  pageTitle = "Dashboard",
  onOpenMobileMenu,
  onNavigate,
  onSignOut,
  pendingHref = null,
}: OsHeaderProps) {
  const pathname = usePathname() || "/dashboard";
  const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync dark mode from document or storage
  useEffect(() => {
    const saved = window.localStorage.getItem("cubicle-theme") || window.sessionStorage.getItem("cubicle-theme");
    const isDark = saved ? saved === "dark" : true;
    setIsDarkMode(isDark);
  }, []);

  // Sticky frosted glass effect on scroll
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Global Ctrl + K search hotkey listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside to close open dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleDropdown = (name: OpenDropdown) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  const toggleTheme = () => {
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    const root = document.documentElement;
    root.classList.toggle("dark", nextDark);
    root.dataset.theme = nextDark ? "dark" : "light";
    try {
      window.localStorage.setItem("cubicle-theme", nextDark ? "dark" : "light");
      window.sessionStorage.setItem("cubicle-theme", nextDark ? "dark" : "light");
    } catch {}
  };

  const handleSearchSelect = (href: string) => {
    setSearchQuery("");
    setSearchFocused(false);
    onNavigate?.(href);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const totalNotifications = DEFAULT_NOTIFICATIONS.reduce((sum, n) => sum + n.count, 0);

  const isAdminUser = userRole.toLowerCase().includes("admin");
  const pendingMemberIndex = pendingHref ? MEMBER_NAV_ITEMS.findIndex((item) => item.route === pendingHref) : -1;
  const memberNavItems = MEMBER_NAV_ITEMS.map((item) => item.route === pendingHref ? { ...item, icon: <LoaderCircle size={18} strokeWidth={1.8} aria-hidden="true" className="nav-pending-spinner" /> } : item);
  const normalizedSearchQuery = searchQuery.toLowerCase().trim();
  const availableSearchModules = SEARCH_MODULES.filter(
    (item) => isAdminUser || item.audience === "member",
  );
  const filteredSearchResults = availableSearchModules.filter((item) => {
    if (!normalizedSearchQuery) return true;
    const searchableText = `${item.label} ${item.category} ${item.keywords ?? ""} ${item.href}`.toLowerCase();
    return searchableText.includes(normalizedSearchQuery);
  });

  return (
    <>
      <header
        ref={headerRef}
        className={`solexa-header ${isScrolled ? "is-scrolled" : ""}`}
      >
        {/* Left: Mobile Hamburger & Page Greeting */}
        <div className="header-left">
          {isAdminUser && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="mobile-hamburger-btn"
              aria-label="Open sidebar"
            >
              <Menu size={18} />
            </button>
          )}

          <div className="greeting-box">
            <span className="greeting-label">{getGreeting()}</span>
            <h1 className="header-page-title">{userName || pageTitle}</h1>
          </div>
        </div>

        {/* Center: member navigation replaces the search bar; admin keeps search. */}
        {isAdminUser ? (
          <div className={`header-search-wrap ${searchFocused ? "is-focused" : ""}`}>
            <Search size={14} className="search-leading-icon" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                setSearchFocused(true);
                setOpenDropdown(null);
              }}
              placeholder="Search records, members, invoices..."
              className="search-input"
            />
            <div className="search-kbd-pill"><span>Ctrl K</span></div>
            {searchFocused && (
              <div className="search-dropdown-menu">
                <div className="search-dropdown-header">
                  {normalizedSearchQuery ? "Matching portal pages" : "Portal pages"}
                </div>
                {filteredSearchResults.length > 0 ? filteredSearchResults.map((result) => {
                  const Icon = result.icon || Search;
                  return (
                    <button key={result.href} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => handleSearchSelect(result.href)} className="search-dropdown-item">
                      <span className="search-item-icon"><Icon size={14} /></span>
                      <div className="search-item-info">
                        <span className="search-item-label">{result.label}</span>
                        <span className="search-item-category">{result.category}</span>
                      </div>
                      <ChevronRight size={13} className="search-item-chevron" />
                    </button>
                  );
                }) : <div className="search-empty-state">No matching screens found.</div>}
              </div>
            )}
          </div>
        ) : (
          <div className="header-nav-wrap" aria-label="Member portal navigation" aria-busy={pendingMemberIndex >= 0}>
            <LiquidNavbar
              items={memberNavItems}
              active={pendingMemberIndex >= 0 ? pendingMemberIndex : Math.max(0, MEMBER_NAV_ITEMS.findIndex((item) => pathname === item.route || pathname.startsWith(`${item.route}/`)))}
              tone={isDarkMode ? "dark" : "light"}
              compact={false}
              className="member-top-tabs"
              onChange={(index) => {
                const href = MEMBER_NAV_ITEMS[index]?.route;
                if (href) onNavigate?.(href);
              }}
            />
          </div>
        )}

        {/* Right: Actions, Theme Switch, Notifications, Profile */}
        <div className="header-actions">
          {/* OS glass Light/Dark Mode Switcher */}
          <LiquidToggle
            checked={isDarkMode}
            onCheckedChange={(nextTheme) => {
              if (nextTheme !== isDarkMode) toggleTheme();
            }}
            tone={isDarkMode ? "dark" : "light"}
            size={40}
            icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
            label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="header-theme-liquid-toggle"
          />

          {/* Notifications Bell Dropdown */}
          <div className="dropdown-anchor">
            <button
              type="button"
              onClick={() => toggleDropdown("notifications")}
              className={`action-icon-btn ${openDropdown === "notifications" ? "is-active" : ""}`}
              aria-label="View notifications"
            >
              <Bell size={16} />
              {totalNotifications > 0 && (
                <span className="notif-badge">{totalNotifications}</span>
              )}
            </button>

            {openDropdown === "notifications" && (
              <div className="header-dropdown-card notif-popover">
                <div className="notif-header-row">
                  <div>
                    <h3 className="notif-title">Action Items</h3>
                    <p className="dropdown-desc">Workspace and billing alerts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(null)}
                    className="notif-close-btn"
                  >
                    <X size={13} />
                  </button>
                </div>

                <div className="notif-list">
                  {DEFAULT_NOTIFICATIONS.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className={`notif-card tone-${n.tone}`}
                      onClick={() => {
                        if (n.href) onNavigate?.(n.href);
                        setOpenDropdown(null);
                      }}
                    >
                      <div className="notif-card-text">
                        <span className="notif-card-label">{n.title}</span>
                        <span className="notif-card-sub">{n.detail}</span>
                      </div>
                      <span className={`notif-pill pill-${n.tone}`}>{n.count}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar Popover */}
          <div className="dropdown-anchor">
            <button
              type="button"
              onClick={() => toggleDropdown("profile")}
              className="user-avatar-btn"
              aria-label="User account menu"
            >
              {initials}
            </button>

            {openDropdown === "profile" && (
              <div className="header-dropdown-card profile-popover">
                <div className="profile-user-summary">
                  <div className="user-big-avatar">{initials}</div>
                  <div className="user-details">
                    <span className="user-full-name">{userName}</span>
                    <span className="user-role-badge">{userRole}</span>
                  </div>
                </div>

                <div className="profile-actions-list">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onNavigate?.("/settings");
                    }}
                    className="profile-menu-item"
                  >
                    <Settings2 size={14} />
                    <span>Company Settings</span>
                  </button>

                  <div className="profile-divider" />

                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onSignOut?.();
                    }}
                    className="profile-menu-item danger-item"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ====================================================================
          COMPLETE EMBEDDED STYLESHEET WITH LIGHT/DARK THEMES & MEDIA QUERIES
          ==================================================================== */}
      <style jsx global>{`
        :root {
          --hdr-bg: var(--surface);
          --hdr-card: var(--surface);
          --hdr-soft: var(--surface-soft);
          --hdr-soft-hover: var(--primary-soft);
          --hdr-border: var(--border);
          --hdr-text: var(--text-primary);
          --hdr-muted: var(--text-muted);
          --hdr-brand: var(--primary);
          --hdr-brand-soft: var(--primary-soft);
          --hdr-brand-text: var(--primary-foreground);
          --hdr-danger: var(--error);
          --hdr-danger-foreground: var(--error-foreground);
          --hdr-danger-soft: color-mix(in srgb, var(--error) 14%, var(--surface));
          --hdr-warning: var(--warning);
          --hdr-warning-soft: var(--warning-soft);
          --hdr-shadow: var(--shadow-sm);
          --hdr-popover-shadow: var(--dialog-shadow);
          --hdr-radius: 18px;
        }

        .dark,
        html[data-theme="dark"] {
          --hdr-bg: var(--surface);
          --hdr-card: var(--surface);
          --hdr-soft: var(--surface-soft);
          --hdr-soft-hover: var(--primary-soft);
          --hdr-border: var(--border);
          --hdr-text: var(--text-primary);
          --hdr-muted: var(--text-muted);
          --hdr-brand: var(--primary);
          --hdr-brand-soft: var(--primary-soft);
          --hdr-brand-text: var(--primary-foreground);
          --hdr-danger: var(--error);
          --hdr-danger-foreground: var(--error-foreground);
          --hdr-danger-soft: color-mix(in srgb, var(--error) 15%, var(--surface));
          --hdr-warning: var(--warning);
          --hdr-warning-soft: var(--warning-soft);
          --hdr-shadow: var(--shadow-sm);
          --hdr-popover-shadow: var(--dialog-shadow);
        }

        /* Top Header Container */
        .solexa-header {
          position: sticky;
          top: 0;
          z-index: 40;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 68px;
          width: 100%;
          max-width: 1900px;
          margin-inline: auto;
          padding: 10px 16px;
          background: transparent;
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
          border-bottom: 0;
          user-select: none;
          transition: background 0.35s ease, backdrop-filter 0.35s ease, box-shadow 0.35s ease;
        }

        .solexa-header.is-scrolled {
          background: color-mix(in srgb, var(--hdr-bg) 74%, transparent);
          backdrop-filter: blur(18px) saturate(100%);
          -webkit-backdrop-filter: blur(18px) saturate(100%);
          box-shadow: var(--hdr-shadow);
        }

        /* Left Header Box */
        .header-left {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .mobile-hamburger-btn {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          border: 1px solid var(--hdr-border);
          background: var(--hdr-soft);
          color: var(--hdr-text);
          cursor: pointer;
        }

        @media (min-width: 1024px) {
          .solexa-header {
            padding-inline: 36px;
          }

          .mobile-hamburger-btn {
            display: none;
          }
        }

        .greeting-box {
          display: flex;
          flex-direction: column;
          line-height: 1.2;
        }

        .greeting-label {
          font-size: 10px;
          color: var(--hdr-muted);
          font-weight: 500;
        }

        .header-page-title {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--hdr-text);
          letter-spacing: -0.02em;
          margin: 0;
        }

        /* Global Search Bar */
        .header-search-wrap {
          position: relative;
          display: none;
          align-items: center;
          width: 100%;
          max-width: 320px;
          margin: 0 auto;
        }

        @media (min-width: 768px) {
          .header-search-wrap {
            display: flex;
          }
        }

        .search-leading-icon {
          position: absolute;
          left: 12px;
          color: var(--hdr-muted);
          pointer-events: none;
        }

        .search-input {
          width: 100%;
          height: 38px;
          padding: 0 54px 0 34px;
          border-radius: 12px;
          border: 1px solid var(--hdr-border);
          background: var(--hdr-soft);
          color: var(--hdr-text);
          font-size: 11px;
          outline: none;
          transition: all 0.2s ease;
        }

        .search-input:focus {
          border-color: var(--hdr-brand);
          background: var(--hdr-card);
          box-shadow: 0 0 0 3px var(--hdr-brand-soft);
        }

        .search-input::placeholder {
          color: var(--hdr-muted);
        }

        .search-kbd-pill {
          position: absolute;
          right: 8px;
          display: flex;
          align-items: center;
          padding: 2px 6px;
          border-radius: 6px;
          background: var(--hdr-card);
          border: 1px solid var(--hdr-border);
          color: var(--hdr-muted);
          font-size: 8.5px;
          font-weight: 600;
          pointer-events: none;
        }

        /* Search Dropdown */
        .search-dropdown-menu {
          position: absolute;
          top: 46px;
          left: 0;
          right: 0;
          max-height: min(70vh, 420px);
          overflow-y: auto;
          background: var(--hdr-card);
          border: 1px solid var(--hdr-border);
          border-radius: var(--hdr-radius);
          box-shadow: var(--hdr-popover-shadow);
          padding: 6px;
          z-index: 60;
          animation: popDown 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .search-dropdown-header {
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--hdr-muted);
          padding: 6px 8px;
        }

        .search-dropdown-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 8px 10px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: var(--hdr-text);
          cursor: pointer;
          text-align: left;
          transition: background 0.15s ease;
        }

        .search-dropdown-item:hover {
          background: var(--hdr-brand-soft);
          color: var(--hdr-brand);
        }

        .search-item-icon {
          display: grid;
          place-items: center;
          width: 26px;
          height: 26px;
          border-radius: 8px;
          background: var(--hdr-soft);
          color: inherit;
        }

        .search-item-info {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .search-item-label {
          font-size: 11.5px;
          font-weight: 600;
        }

        .search-item-category {
          font-size: 9px;
          color: var(--hdr-muted);
        }

        .search-item-chevron {
          color: var(--hdr-muted);
        }

        .search-empty-state {
          padding: 16px;
          text-align: center;
          font-size: 11px;
          color: var(--hdr-muted);
        }

        /* Right Actions */
        .header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .action-icon-btn {
          position: relative;
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 12px;
          border: 1px solid var(--hdr-border);
          background: var(--hdr-soft);
          color: var(--hdr-text);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .action-icon-btn:hover,
        .action-icon-btn.is-active {
          background: var(--hdr-brand-soft);
          color: var(--hdr-brand);
          border-color: var(--hdr-brand);
        }

        /* Segmented Theme Switch */
        .theme-switch {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: row;
          width: 108px;
          height: 36px;
          gap: 2px;
          padding: 3px;
          border-radius: 12px;
          border: 1px solid var(--hdr-border);
          background: var(--hdr-soft);
        }

        .theme-option {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          flex: 1 1 0;
          height: 28px;
          border-radius: 9px;
          opacity: 0.65;
          font-size: 10px;
          font-weight: 600;
          color: var(--hdr-text);
          transition: all 0.2s ease;
        }

        .theme-option.is-active {
          opacity: 1;
          color: var(--hdr-brand);
          background: var(--hdr-card);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        }

        @media (max-width: 639px) {
          .theme-switch {
            width: 36px;
            padding: 0;
          }
          .theme-option:not(.is-active) {
            display: none;
          }
          .theme-option > span {
            display: none;
          }
        }

        /* Notification Badge */
        .notif-badge {
          position: absolute;
          top: -3px;
          right: -3px;
          display: grid;
          place-items: center;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 9999px;
          background: var(--hdr-danger);
          color: var(--hdr-danger-foreground);
          font-size: 8.5px;
          font-weight: 800;
          box-shadow: 0 2px 6px rgba(220, 38, 38, 0.4);
        }

        .dropdown-anchor {
          position: relative;
        }
        /* User Avatar Button */
        .user-avatar-btn {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          border-radius: 9999px;
          border: none;
          background: var(--hdr-brand);
          color: var(--hdr-brand-text);
          font-size: 7px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0, 76, 57, 0.25);
          transition: transform 0.2s ease;
        }

        .user-avatar-btn:hover {
          transform: scale(1.04);
        }

        /* Shared Dropdown Cards */
        .header-dropdown-card {
          position: absolute;
          right: 0;
          top: 46px;
          z-index: 70;
          background: var(--hdr-card);
          border: 1px solid var(--hdr-border);
          border-radius: var(--hdr-radius);
          box-shadow: var(--hdr-popover-shadow);
          animation: popDown 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .dropdown-title-row {
          padding: 12px 14px 6px;
        }

        .dropdown-main-title {
          font-size: 12px;
          font-weight: 700;
          color: var(--hdr-text);
          margin: 0;
        }

        .dropdown-desc {
          font-size: 9.5px;
          color: var(--hdr-muted);
          margin: 2px 0 0;
        }

        /* Notifications Popover */
        .notif-popover {
          width: 310px;
          padding: 12px;
        }

        .notif-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--hdr-border);
        }

        .notif-title {
          font-size: 12px;
          font-weight: 700;
          margin: 0;
          color: var(--hdr-text);
        }

        .notif-close-btn {
          width: 24px;
          height: 24px;
          display: grid;
          place-items: center;
          border-radius: 6px;
          border: none;
          background: var(--hdr-soft);
          color: var(--hdr-muted);
          cursor: pointer;
        }

        .notif-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 10px;
        }

        .notif-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid var(--hdr-border);
          background: var(--hdr-soft);
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }

        .notif-card:hover {
          background: var(--hdr-soft-hover);
          transform: translateX(2px);
        }

        .notif-card-text {
          display: flex;
          flex-direction: column;
        }

        .notif-card-label {
          font-size: 11px;
          font-weight: 600;
          color: var(--hdr-text);
        }

        .notif-card-sub {
          font-size: 9px;
          color: var(--hdr-muted);
        }

        .notif-pill {
          padding: 3px 8px;
          border-radius: 9999px;
          font-size: 9.5px;
          font-weight: 700;
        }

        .pill-danger {
          background: var(--hdr-danger-soft);
          color: var(--hdr-danger);
        }
        .pill-warning {
          background: var(--hdr-warning-soft);
          color: var(--hdr-warning);
        }
        .pill-brand {
          background: var(--hdr-brand-soft);
          color: var(--hdr-brand);
        }

        /* Profile Popover */
        .profile-popover {
          width: 220px;
          padding: 8px;
        }

        .profile-user-summary {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px;
          border-radius: 12px;
          background: var(--hdr-soft);
          margin-bottom: 6px;
        }

        .user-big-avatar {
          width: 32px;
          height: 32px;
          border-radius: 10px;
          background: var(--hdr-brand);
          color: var(--hdr-brand-text);
          display: grid;
          place-items: center;
          font-size: 12px;
          font-weight: 700;
        }

        .user-details {
          display: flex;
          flex-direction: column;
        }

        .user-full-name {
          font-size: 11.5px;
          font-weight: 700;
          color: var(--hdr-text);
        }

        .user-role-badge {
          font-size: 9px;
          color: var(--hdr-muted);
        }

        .profile-actions-list {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .profile-menu-item {
          display: flex;
          align-items: center;
          gap: 9px;
          width: 100%;
          padding: 8px 10px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: var(--hdr-text);
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
          text-align: left;
        }

        .profile-menu-item:hover {
          background: var(--hdr-soft);
        }

        .profile-divider {
          height: 1px;
          background: var(--hdr-border);
          margin: 4px 0;
        }

        .profile-menu-item.danger-item {
          color: var(--hdr-danger);
        }

        .profile-menu-item.danger-item:hover {
          background: var(--hdr-danger-soft);
        }

        /* Member portal navigation uses the former search slot. */
        .header-nav-wrap {
          min-width: 0;
          flex: 1 1 auto;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow-x: auto;
          scrollbar-width: none;
        }

        .header-nav-wrap::-webkit-scrollbar {
          display: none;
        }

        .member-top-tabs {
          flex: 0 0 auto;
          max-width: 100%;
        }

        /* The light navigation should sit flat without the Nimbus outer elevation. */
        .member-top-tabs[data-tone="light"] .nimbus-glass {
          box-shadow: inset 0 1px 1px var(--n-rim), inset 0 0 0 1px rgba(255, 255, 255, 0.2);
        }

        .member-top-tabs .nimbus-item {
          height: 38px;
          padding-inline: 11px;
          font-size: 11px;
        }

        .member-top-tabs .nimbus-label {
          white-space: nowrap;
        }

        .member-top-tabs .nav-pending-spinner {
          animation: navPendingSpin 0.8s linear infinite;
        }

        @keyframes navPendingSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1023px) {
          .solexa-header {
            flex-wrap: wrap;
          }

          .header-nav-wrap {
            order: 3;
            flex-basis: 100%;
            justify-content: flex-start;
            margin: 2px -4px 0;
            padding-bottom: 2px;
          }

          .member-top-tabs {
            width: max-content;
          }
        }

        @media (max-width: 639px) {
          /* Mobile member navigation becomes an icon-only bottom dock. */
          .member-portal-main {
            padding-bottom: 96px !important;
          }

          /* backdrop-filter on the sticky header would make fixed descendants scroll with it. */
          .solexa-header.is-scrolled {
            backdrop-filter: none;
            -webkit-backdrop-filter: none;
          }

          .header-nav-wrap {
            position: fixed;
            left: 50%;
            bottom: calc(16px + env(safe-area-inset-bottom));
            z-index: 80;
            display: flex;
            width: max-content;
            max-width: calc(100vw - 24px);
            flex-basis: auto;
            margin: 0;
            padding: 0;
            overflow-x: visible;
            transform: translateX(-50%);
            filter: drop-shadow(0 10px 24px rgba(0, 0, 0, 0.18));
          }

          .member-top-tabs {
            width: max-content;
            max-width: calc(100vw - 24px);
          }

          .member-top-tabs .nimbus-item {
            width: 44px;
            height: 42px;
            padding: 0;
            justify-content: center;
            gap: 0;
            font-size: 10px;
          }

          .member-top-tabs .nimbus-label {
            display: none;
          }
        }

        /* Animation */
        @keyframes popDown {
          from {
            opacity: 0;
            transform: translateY(-6px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </>
  );
}

export default OsHeader;
