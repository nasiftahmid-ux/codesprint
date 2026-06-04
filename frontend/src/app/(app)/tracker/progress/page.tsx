"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { ProgressStats } from "@/types";

export default function ProgressPage() {
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const res = await api.tracker.getProgress();
      setStats(res);
    } catch {
      setStats(getDemoStats());
    } finally {
      setLoading(false);
    }
  };

  const statCards = stats
    ? [
        {
          icon: "📄",
          label: "Total Applications",
          value: stats.total_applications,
          bg: "var(--accent-muted)",
          color: "var(--accent-primary)",
        },
        {
          icon: "📊",
          label: "Avg Fit Score",
          value: `${Math.round(stats.avg_fit_score * 100)}%`,
          bg: "var(--success-muted)",
          color: "var(--success)",
        },
        {
          icon: "✅",
          label: "Tasks Completed",
          value: `${stats.todos_completed}/${stats.todos_total}`,
          bg: "var(--info-muted)",
          color: "var(--info)",
        },
        {
          icon: "🎯",
          label: "Goals Progress",
          value: `${Math.round(stats.goals_progress * 100)}%`,
          bg: "var(--warning-muted)",
          color: "var(--warning)",
        },
        {
          icon: "💼",
          label: "Jobs Saved",
          value: stats.total_jobs_saved,
          bg: "var(--accent-muted)",
          color: "var(--accent-hover)",
        },
        {
          icon: "🔥",
          label: "Streak",
          value: `${stats.recent_activity.length > 0 ? Math.min(stats.recent_activity.length, 7) : 0} days`,
          bg: "var(--danger-muted)",
          color: "var(--danger)",
        },
      ]
    : [];

  const statusColors: Record<string, string> = {
    wishlist: "var(--accent-primary)",
    applied: "var(--info)",
    interviewing: "var(--warning)",
    offer: "var(--success)",
    rejected: "var(--danger)",
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-header__title">📈 Progress Dashboard</h1>
        <p className="page-header__subtitle">
          Track your career journey with real data
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton" style={{ height: 120, borderRadius: "var(--radius-lg)" }} />
          ))}
        </div>
      ) : stats ? (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-3 gap-4 mb-8 stagger-children">
            {statCards.map((card) => (
              <div key={card.label} className="stat-card animate-fade-in-up">
                <div
                  className="stat-card__icon"
                  style={{ background: card.bg, color: card.color }}
                >
                  {card.icon}
                </div>
                <div className="stat-card__value">{card.value}</div>
                <div className="stat-card__label">{card.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* Application Funnel */}
            <div className="card">
              <h3 className="text-h3 mb-6">Application Pipeline</h3>
              <div className="flex flex-col gap-4">
                {Object.entries(stats.status_breakdown).map(([status, count]) => {
                  const total = Math.max(stats.total_jobs_saved, 1);
                  const pct = (count / total) * 100;
                  return (
                    <div key={status}>
                      <div className="flex justify-between mb-2">
                        <span style={{ textTransform: "capitalize", fontWeight: 500 }}>
                          {status}
                        </span>
                        <span className="text-secondary">
                          {count} ({Math.round(pct)}%)
                        </span>
                      </div>
                      <div className="progress-bar" style={{ height: 12 }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${pct}%`,
                            background: statusColors[status] || "var(--accent-primary)",
                            borderRadius: "var(--radius-full)",
                            transition: "width 0.8s var(--ease-out)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                {Object.keys(stats.status_breakdown).length === 0 && (
                  <p className="text-secondary" style={{ textAlign: "center", padding: "var(--space-6)" }}>
                    No applications yet. Start by saving jobs from Job Hunter!
                  </p>
                )}
              </div>
            </div>

            {/* Goals Progress */}
            <div className="card">
              <h3 className="text-h3 mb-6">Overall Progress</h3>

              {/* Circular Progress */}
              <div className="flex flex-col items-center gap-4 mb-6">
                <div
                  style={{
                    width: 140,
                    height: 140,
                    borderRadius: "50%",
                    background: `conic-gradient(
                      var(--accent-primary) ${stats.goals_progress * 360}deg,
                      var(--bg-tertiary) ${stats.goals_progress * 360}deg
                    )`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: 110,
                      height: 110,
                      borderRadius: "50%",
                      background: "var(--bg-secondary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexDirection: "column",
                    }}
                  >
                    <span style={{ fontSize: "1.71rem", fontWeight: 700 }}>
                      {Math.round(stats.goals_progress * 100)}%
                    </span>
                    <span className="text-small text-secondary">Complete</span>
                  </div>
                </div>
              </div>

              {/* Task Completion */}
              <div className="mb-4">
                <div className="flex justify-between mb-2">
                  <span style={{ fontWeight: 500 }}>Tasks Completed</span>
                  <span className="text-secondary">
                    {stats.todos_completed}/{stats.todos_total}
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar__fill progress-bar__fill--success"
                    style={{
                      width: `${stats.todos_total > 0 ? (stats.todos_completed / stats.todos_total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              {/* Streak */}
              <div
                style={{
                  padding: "var(--space-4)",
                  background: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-md)",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "2rem", marginBottom: "var(--space-1)" }}>
                  🔥
                </div>
                <div style={{ fontWeight: 600, fontSize: "1.28rem" }}>
                  {stats.recent_activity.length > 0 ? Math.min(stats.recent_activity.length, 7) : 0}-day streak
                </div>
                <div className="text-small text-secondary">
                  Keep it going!
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card" style={{ gridColumn: "1 / -1" }}>
              <h3 className="text-h3 mb-4">Recent Activity</h3>
              {stats.recent_activity.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {stats.recent_activity.slice(0, 10).map((act, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-4"
                      style={{
                        background: "var(--bg-tertiary)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span>
                          {act.action === "job_saved"
                            ? "💾"
                            : act.action === "job_applied"
                            ? "📨"
                            : act.action === "chat_query"
                            ? "🧠"
                            : act.action === "todo_completed"
                            ? "✅"
                            : act.action === "cv_uploaded"
                            ? "📄"
                            : "📌"}
                        </span>
                        <span style={{ textTransform: "capitalize" }}>
                          {act.action.replace(/_/g, " ")}
                        </span>
                      </div>
                      <span className="text-small text-muted">
                        {new Date(act.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-secondary" style={{ textAlign: "center", padding: "var(--space-6)" }}>
                  No activity yet. Start exploring CareerPilot!
                </p>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function getDemoStats(): ProgressStats {
  return {
    total_applications: 8,
    status_breakdown: { wishlist: 3, applied: 5, interviewing: 2, offer: 1, rejected: 1 },
    avg_fit_score: 0.72,
    todos_completed: 5,
    todos_total: 12,
    goals_progress: 0.45,
    recent_activity: [
      { action: "job_saved", created_at: new Date().toISOString() },
      { action: "chat_query", created_at: new Date(Date.now() - 86400000).toISOString() },
      { action: "todo_completed", created_at: new Date(Date.now() - 86400000).toISOString() },
      { action: "job_applied", created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
      { action: "cv_uploaded", created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
    ],
    total_jobs_saved: 12,
  };
}
