"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { SavedJob, JobStatus } from "@/types";

const COLUMNS: { id: JobStatus; label: string; icon: string; color: string }[] = [
  { id: "wishlist", label: "Wishlist", icon: "💜", color: "var(--accent-primary)" },
  { id: "applied", label: "Applied", icon: "📨", color: "var(--info)" },
  { id: "interviewing", label: "Interviewing", icon: "🎤", color: "var(--warning)" },
  { id: "offer", label: "Offer", icon: "🎉", color: "var(--success)" },
];

export default function KanbanPage() {
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedJob, setDraggedJob] = useState<SavedJob | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      const res = await api.jobs.getSaved();
      setJobs(res.jobs);
    } catch {
      setJobs(getDemoKanbanJobs());
    } finally {
      setLoading(false);
    }
  };

  const getColumnJobs = (status: JobStatus) =>
    jobs.filter((j) => j.status === status);

  const handleDragStart = (job: SavedJob) => {
    setDraggedJob(job);
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    setDragOverCol(colId);
  };

  const handleDragLeave = () => {
    setDragOverCol(null);
  };

  const handleDrop = async (targetStatus: JobStatus) => {
    setDragOverCol(null);
    if (!draggedJob || draggedJob.status === targetStatus) {
      setDraggedJob(null);
      return;
    }

    // Optimistic update
    setJobs((prev) =>
      prev.map((j) =>
        j.id === draggedJob.id ? { ...j, status: targetStatus } : j
      )
    );
    setDraggedJob(null);

    try {
      await api.jobs.update(draggedJob.id, { status: targetStatus });
    } catch {
      // Revert on failure
      loadJobs();
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-header__title">📋 Application Tracker</h1>
        <p className="page-header__subtitle">
          Drag and drop to update application status
        </p>
      </div>

      {loading ? (
        <div className="kanban">
          {COLUMNS.map((col) => (
            <div key={col.id} className="kanban__column">
              <div className="kanban__column-header">
                <span className="kanban__column-title">
                  {col.icon} {col.label}
                </span>
              </div>
              <div className="kanban__cards">
                {[1, 2].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 90, borderRadius: "var(--radius-md)" }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="kanban">
          {COLUMNS.map((col) => {
            const colJobs = getColumnJobs(col.id);
            return (
              <div
                key={col.id}
                className="kanban__column"
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDragLeave={handleDragLeave}
                onDrop={() => handleDrop(col.id)}
                style={
                  dragOverCol === col.id
                    ? {
                        borderColor: col.color,
                        background: "var(--bg-tertiary)",
                      }
                    : {}
                }
              >
                <div className="kanban__column-header">
                  <span className="kanban__column-title">
                    {col.icon} {col.label}
                  </span>
                  <span className="kanban__column-count">{colJobs.length}</span>
                </div>
                <div className="kanban__cards">
                  {colJobs.map((job) => (
                    <div
                      key={job.id}
                      className={`kanban__card ${
                        draggedJob?.id === job.id ? "kanban__card--dragging" : ""
                      }`}
                      draggable
                      onDragStart={() => handleDragStart(job)}
                      onDragEnd={() => setDraggedJob(null)}
                    >
                      <div className="kanban__card-title">{job.title}</div>
                      <div className="kanban__card-company">{job.company}</div>
                      <div className="kanban__card-meta">
                        <span className="text-small text-muted">
                          {job.location || "Remote"}
                        </span>
                        {job.fit_score != null && (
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
                      </div>
                    </div>
                  ))}
                  {colJobs.length === 0 && (
                    <div
                      style={{
                        padding: "var(--space-6)",
                        textAlign: "center",
                        color: "var(--text-muted)",
                        fontSize: "0.857rem",
                        border: "1px dashed var(--border)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      Drop jobs here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getDemoKanbanJobs(): SavedJob[] {
  const now = new Date().toISOString();
  return [
    { id: "1", user_id: "demo", title: "ML Engineer", company: "TechCorp", location: "Dhaka", status: "wishlist", fit_score: 0.87, created_at: now, updated_at: now },
    { id: "2", user_id: "demo", title: "Data Scientist", company: "DataDriven", location: "Dhaka", status: "applied", fit_score: 0.78, created_at: now, updated_at: now },
    { id: "3", user_id: "demo", title: "Backend Engineer", company: "Pathao", location: "Dhaka", status: "applied", fit_score: 0.65, created_at: now, updated_at: now },
    { id: "4", user_id: "demo", title: "AI Research Asst", company: "BUET AI Lab", location: "Dhaka", status: "interviewing", fit_score: 0.72, created_at: now, updated_at: now },
    { id: "5", user_id: "demo", title: "SWE Intern", company: "Google", location: "Singapore", status: "wishlist", fit_score: 0.55, created_at: now, updated_at: now },
  ];
}
