"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

const navItems = [
  { href: "/dashboard", icon: "🏠", label: "Dashboard" },
  { href: "/jobs", icon: "🔍", label: "Job Hunter" },
  { href: "/assistant", icon: "🧠", label: "AI Assistant" },
  { href: "/tracker/kanban", icon: "📋", label: "Tracker" },
  { href: "/profile", icon: "👤", label: "Profile" },
];

const trackerSubItems = [
  { href: "/tracker/kanban", icon: "📌", label: "Kanban Board" },
  { href: "/tracker/calendar", icon: "📅", label: "Calendar" },
  { href: "/tracker/todos", icon: "✅", label: "To-Do List" },
  { href: "/tracker/progress", icon: "📈", label: "Progress" },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isTrackerPage = pathname.startsWith("/tracker");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar__logo">
          <div className="sidebar__logo-icon">🚀</div>
          <span className="sidebar__logo-text">
            Career<span className="text-gradient">Pilot</span>
          </span>
        </div>

        <nav className="sidebar__nav">
          <div className="sidebar__section-label">Main</div>
          {navItems.map((item) => {
            const isActive =
              item.href === "/tracker/kanban"
                ? isTrackerPage
                : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar__nav-item ${isActive ? "sidebar__nav-item--active" : ""}`}
              >
                <span className="sidebar__nav-icon">{item.icon}</span>
                <span className="sidebar__nav-label">{item.label}</span>
              </Link>
            );
          })}

          {isTrackerPage && (
            <>
              <div className="sidebar__section-label">Tracker</div>
              {trackerSubItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar__nav-item ${pathname === item.href ? "sidebar__nav-item--active" : ""}`}
                >
                  <span className="sidebar__nav-icon">{item.icon}</span>
                  <span className="sidebar__nav-label">{item.label}</span>
                </Link>
              ))}
            </>
          )}
        </nav>

        <div className="sidebar__user">
          <div className="sidebar__avatar">D</div>
          <div className="sidebar__user-info">
            <div className="sidebar__user-name">Demo User</div>
            <div className="sidebar__user-email">demo@careerpilot.ai</div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">{children}</main>
    </div>
  );
}
