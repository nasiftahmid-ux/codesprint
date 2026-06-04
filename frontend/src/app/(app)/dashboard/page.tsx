"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { ProgressStats, SavedJob } from "@/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [recentJobs, setRecentJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [progressRes, jobsRes] = await Promise.all([
        api.tracker.getProgress().catch(() => null),
        api.jobs.getSaved().catch(() => ({ jobs: [] })),
      ]);
      if (progressRes) setStats(progressRes);
      setRecentJobs((jobsRes as { jobs: SavedJob[] }).jobs.slice(0, 5));
    } catch {
      // Use demo data
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      icon: "📄",
      label: "Applications",
      value: stats?.total_applications ?? 0,
      color: "var(--accent-muted)",
      iconColor: "var(--accent-primary)",
      trend: "+3 this week",
      trendUp: true,
    },
    {
      icon: "📊",
      label: "Avg Fit Score",
      value: stats ? `${Math.round(stats.avg_fit_score * 100)}%` : "—",
      color: "var(--success-muted)",
      iconColor: "var(--success)",
    },
    {
      icon: "✅",
      label: "Tasks Done",
      value: `${stats?.todos_completed ?? 0}/${stats?.todos_total ?? 0}`,
      color: "var(--info-muted)",
      iconColor: "var(--info)",
    },
    {
      icon: "🎯",
      label: "Goal Progress",
      value: stats ? `${Math.round(stats.goals_progress * 100)}%` : "—",
      color: "var(--warning-muted)",
      iconColor: "var(--warning)",
    },
  ];

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="animate-fade-in">
      {/* Welcome Banner */}
      <div className="welcome-banner mb-8">
        <h1 className="welcome-banner__greeting">
          {getTimeGreeting()}, <span className="text-gradient">User</span> 👋
        </h1>
        <p className="welcome-banner__message">
          {stats && stats.total_applications > 0
            ? `You've saved ${stats.total_jobs_saved} jobs and completed ${stats.todos_completed} tasks. Keep the momentum going!`
            : "Upload your CV to get started. Let AI find your perfect career match."}
        </p>
        <div className="welcome-banner__actions">
          <Link href="/jobs" className="btn btn-primary">
            🔍 Search Jobs
          </Link>
          <Link href="/assistant" className="btn btn-secondary">
            🧠 Chat with AI
          </Link>
          <Link href="/profile" className="btn btn-secondary">
            📄 View Profile
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4 mb-8 stagger-children">
        {statCards.map((card) => (
          <div key={card.label} className="stat-card animate-fade-in-up">
            <div
              className="stat-card__icon"
              style={{ background: card.color, color: card.iconColor }}
            >
              {card.icon}
            </div>
            <div className="stat-card__value">{loading ? "—" : card.value}</div>
            <div className="stat-card__label">{card.label}</div>
            {card.trend && (
              <div className={`stat-card__trend ${card.trendUp ? "stat-card__trend--up" : ""}`}>
                {card.trend}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Two Column: Recent Jobs + Quick Actions */}
      <div className="grid grid-cols-2 gap-6">
        {/* Recent Jobs */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-h3">Recent Saved Jobs</h2>
            <Link href="/jobs" className="btn btn-ghost btn-sm">
              View All →
            </Link>
          </div>
          {recentJobs.length === 0 ? (
            <div className="empty-state" style={{ padding: "var(--space-8)" }}>
              <div className="empty-state__icon">🔍</div>
              <p className="empty-state__title">No saved jobs yet</p>
              <p className="empty-state__text">
                Search for jobs and save them to track your applications.
              </p>
              <Link href="/jobs" className="btn btn-primary btn-sm">
                Search Jobs
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between p-4"
                  style={{
                    background: "var(--bg-tertiary)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500, marginBottom: 2 }}>
                      {job.title}
                    </div>
                    <div className="text-small text-secondary">
                      {job.company}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {job.fit_score && (
                      <span
                        className={`badge ${
                          job.fit_score >= 0.8
                            ? "badge-success"
                            : job.fit_score >= 0.6
                            ? "badge-warning"
                            : "badge-danger"
                        }`}
                      >
                        {Math.round(job.fit_score * 100)}%
                      </span>
                    )}
                    <span className="badge badge-neutral">{job.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 className="text-h3 mb-4">Quick Actions</h2>
          <div className="flex flex-col gap-3">
            {[
              {
                href: "/profile",
                icon: "📄",
                label: "Upload / Update CV",
                desc: "Keep your profile current",
              },
              {
                href: "/jobs",
                icon: "🔍",
                label: "Find New Jobs",
                desc: "AI-powered job search",
              },
              {
                href: "/assistant",
                icon: "🧠",
                label: "Ask AI Assistant",
                desc: "Get career advice",
              },
              {
                href: "/tracker/kanban",
                icon: "📋",
                label: "Track Applications",
                desc: "Manage your pipeline",
              },
              {
                href: "/tracker/todos",
                icon: "✅",
                label: "View To-Do List",
                desc: "Stay on track",
              },
            ].map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="flex items-center gap-4 p-4"
                style={{
                  background: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border)",
                  textDecoration: "none",
                  color: "inherit",
                  transition: "all var(--duration-fast) ease",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border-hover)";
                  (e.currentTarget as HTMLElement).style.background = "var(--bg-quaternary)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                  (e.currentTarget as HTMLElement).style.background = "var(--bg-tertiary)";
                }}
              >
                <span style={{ fontSize: "1.5rem" }}>{action.icon}</span>
                <div>
                  <div style={{ fontWeight: 500 }}>{action.label}</div>
                  <div className="text-small text-secondary">{action.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
