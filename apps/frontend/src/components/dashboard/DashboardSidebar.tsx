"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Bell,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/utils/utils";
import { useUnreadCount } from "@/hooks/useNotifications";

const navItems = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My bookings",
    href: "/dashboard/bookings",
    icon: CalendarDays,
  },
  {
    label: "Notifications",
    href: "/dashboard/notifications",
    icon: Bell,
  },
];

function SidebarContent({
  onNavClick,
  unreadCount,
}: {
  onNavClick?: () => void;
  unreadCount: number;
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-start px-4 py-5 border-b border-border shrink-0">
        <Link href="/" className="flex items-center">
          <div className="relative flex items-center justify-center w-12 h-12 overflow-hidden rounded-full bg-[#8bd8a6] shadow-sm ring-2 ring-[#8bd8a6]/40">
            <Image
              src="/eco-logo-nobg.png"
              alt="ECO Transport"
              width={52}
              height={52}
              className="h-full w-full object-cover"
              priority
            />
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-3 mb-3">
          Menu
        </p>
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          const showBadge =
            item.href === "/dashboard/notifications" && unreadCount > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group",
                isActive
                  ? "bg-secondary text-secondary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  isActive ? "text-primary" : "",
                )}
              />
              <span className="flex-1">{item.label}</span>
              {showBadge && (
                <span className="text-[10px] font-bold bg-primary text-primary-foreground rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
              {isActive && (
                <ChevronRight className="w-3.5 h-3.5 text-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-border shrink-0">
        <p className="text-xs text-muted-foreground text-center">
          My account
        </p>
      </div>
    </div>
  );
}

export function DashboardSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { data: unread } = useUnreadCount(true);
  const unreadCount = unread?.count ?? 0;

  useEffect(() => {
    const timer = setTimeout(() => setMobileOpen(false), 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const timer = setTimeout(() => {
      document.body.style.overflow = mobileOpen ? "hidden" : "";
    }, 0);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3.5 left-4 z-40 w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground shadow-sm"
        aria-label="Open sidebar"
      >
        <Menu className="w-4 h-4" />
      </button>

      <aside className="hidden lg:flex w-56 fixed inset-y-0 left-0 z-30 bg-card border-r border-border flex-col">
        <SidebarContent unreadCount={unreadCount} />
      </aside>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "lg:hidden fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border flex flex-col",
          "transition-transform duration-300 ease-in-out shadow-2xl",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
        <SidebarContent
          onNavClick={() => setMobileOpen(false)}
          unreadCount={unreadCount}
        />
      </aside>
    </>
  );
}
