"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { JobCard } from "@/types";

function FitScoreBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const level = pct >= 80 ? "high" : pct >= 60 ? "medium" : "low";
  return (
    <div className={`fit-score fit-score--${level}`}>
      <div className="fit-score__circle">{pct}%</div>
    </div>
  );
}

function FitBreakdownBars({ breakdown }: { breakdown: JobCard["fit_breakdown"] }) {
  const bars = [
    { label: "Skills", value: breakdown?.skills_match ?? 0, weight: "40%" },
    { label: "Experience", value: breakdown?.experience_match ?? 0, weight: "30%" },
    { label: "Education", value: breakdown?.education_match ?? 0, weight: "20%" },
    { label: "Projects", value: breakdown?.project_match ?? 0, weight: "10%" },
  ];

  return (
    <div className="fit-score__breakdown">
      {bars.map((bar) => (
        <div key={bar.label} className="fit-score__bar-group">
          <div className="fit-score__bar-label">
            <span className="fit-score__bar-name">
              {bar.label} <span className="text-muted">({bar.weight})</span>
            </span>
            <span className="fit-score__bar-value">
              {Math.round(bar.value * 100)}%
            </span>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-bar__fill ${
                bar.value >= 0.8
                  ? "progress-bar__fill--success"
                  : bar.value >= 0.6
                  ? "progress-bar__fill--warning"
                  : "progress-bar__fill--danger"
              }`}
              style={{ width: `${bar.value * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function JobsPage() {
  const [query, setQuery] = useState("");
  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobCard | null>(null);
  const [savingJob, setSavingJob] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    setSelectedJob(null);
    try {
      const res = await api.jobs.search({ query, count: 8 });
      setJobs(res.jobs);
    } catch {
      // Use demo data on failure
      setJobs(getDemoJobs());
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJob = async (job: JobCard) => {
    setSavingJob(job.title);
    try {
      await api.jobs.save({
        title: job.title,
        company: job.company,
        location: job.location,
        salary_range: job.salary_range,
        description: job.description,
        url: job.url,
        source: job.source,
        fit_score: job.fit_score,
        fit_breakdown: job.fit_breakdown,
        fit_reasoning: job.fit_reasoning,
      });
    } catch {
      // Silently handle for demo
    } finally {
      setSavingJob(null);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-header__title">🔍 Job Hunter Agent</h1>
        <p className="page-header__subtitle">
          Search with natural language. AI scores each match against your CV.
        </p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="mb-8">
        <div className="flex gap-3">
          <input
            className="input input-lg flex-1"
            type="text"
            placeholder='Try: "Find me ML internships in Dhaka" or "Remote React developer jobs"'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading || !query.trim()}
          >
            {loading ? <span className="spinner" /> : "Search"}
          </button>
        </div>
        {/* Recent search suggestions */}
        <div className="flex gap-2 mt-4">
          {[
            "ML internships in Dhaka",
            "Remote Python developer",
            "Software Engineer Bangladesh",
            "Data Science intern",
          ].map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="chat-quick-prompt"
              onClick={() => {
                setQuery(suggestion);
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </form>

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center gap-4" style={{ padding: "var(--space-12)" }}>
          <div className="spinner spinner--lg" />
          <div>
            <p style={{ fontWeight: 500, marginBottom: 4 }}>
              Agent is searching and scoring jobs...
            </p>
            <p className="text-small text-secondary">
              Searching web → Retrieving your CV → Computing fit scores
            </p>
          </div>
          <div className="processing-steps" style={{ width: "100%" }}>
            <div className="processing-step processing-step--done">
              ✅ Parsing your search query
            </div>
            <div className="processing-step processing-step--active">
              <span className="spinner" style={{ width: 16, height: 16 }} /> Searching
              Google Jobs via SerpAPI
            </div>
            <div className="processing-step processing-step--pending">
              ⏳ Scoring each job against your CV
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && searched && (
        <div>
          <p className="text-secondary mb-4">
            Found <strong style={{ color: "var(--text-primary)" }}>{jobs.length}</strong>{" "}
            jobs, ranked by fit score
          </p>

          <div className="flex gap-6">
            {/* Job Cards Grid */}
            <div className="flex-1">
              <div className="grid grid-cols-2 gap-4 stagger-children">
                {jobs.map((job, i) => (
                  <div
                    key={`${job.title}-${i}`}
                    className={`job-card ${selectedJob === job ? "animate-glow" : ""}`}
                    onClick={() => setSelectedJob(job)}
                    style={
                      selectedJob === job
                        ? { borderColor: "var(--accent-primary)" }
                        : {}
                    }
                  >
                    <div className="job-card__header">
                      <div>
                        <div className="job-card__title">{job.title}</div>
                        <div className="job-card__company">{job.company}</div>
                      </div>
                      <FitScoreBadge score={job.fit_score} />
                    </div>

                    <div className="job-card__meta">
                      <span className="job-card__meta-item">
                        📍 {job.location || "Not specified"}
                      </span>
                      {job.salary_range && (
                        <span className="job-card__meta-item">
                          💰 {job.salary_range}
                        </span>
                      )}
                      {job.posted && (
                        <span className="job-card__meta-item">
                          🕐 {job.posted}
                        </span>
                      )}
                    </div>

                    {job.fit_reasoning && (
                      <div className="job-card__reasoning">
                        &ldquo;{job.fit_reasoning}&rdquo;
                      </div>
                    )}

                    <div className="job-card__actions">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedJob(job);
                        }}
                      >
                        Details
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveJob(job);
                        }}
                        disabled={savingJob === job.title}
                      >
                        {savingJob === job.title ? (
                          <span className="spinner" style={{ width: 14, height: 14 }} />
                        ) : (
                          "💾 Save"
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detail Panel */}
            {selectedJob && (
              <div
                className="animate-slide-in-right"
                style={{
                  width: 380,
                  flexShrink: 0,
                  position: "sticky",
                  top: "var(--space-8)",
                  alignSelf: "flex-start",
                }}
              >
                <div className="card" style={{ padding: "var(--space-6)" }}>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-h3">{selectedJob.title}</h3>
                      <p className="text-secondary">{selectedJob.company}</p>
                    </div>
                    <button
                      className="btn btn-ghost btn-icon"
                      onClick={() => setSelectedJob(null)}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Score Breakdown */}
                  <div className="mb-6">
                    <h4
                      className="text-small"
                      style={{
                        fontWeight: 600,
                        marginBottom: "var(--space-3)",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        color: "var(--text-muted)",
                      }}
                    >
                      Fit Score Breakdown
                    </h4>
                    <div
                      className="flex items-center gap-4 mb-4"
                      style={{
                        padding: "var(--space-4)",
                        background: "var(--bg-tertiary)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      <FitScoreBadge score={selectedJob.fit_score} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "1.14rem" }}>
                          {Math.round(selectedJob.fit_score * 100)}% Match
                        </div>
                        <div className="text-small text-secondary">
                          0.4×skills + 0.3×exp + 0.2×edu + 0.1×proj
                        </div>
                      </div>
                    </div>
                    <FitBreakdownBars breakdown={selectedJob.fit_breakdown} />
                  </div>

                  {/* Matched Skills */}
                  {selectedJob.matched_skills?.length > 0 && (
                    <div className="mb-4">
                      <h4
                        className="text-small mb-2"
                        style={{
                          fontWeight: 600,
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        Matched Skills
                      </h4>
                      <div className="tag-cloud">
                        {selectedJob.matched_skills.map((s) => (
                          <span key={s} className="tag tag--matched">
                            ✓ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Missing Skills */}
                  {selectedJob.missing_skills?.length > 0 && (
                    <div className="mb-6">
                      <h4
                        className="text-small mb-2"
                        style={{
                          fontWeight: 600,
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        Missing Skills
                      </h4>
                      <div className="tag-cloud">
                        {selectedJob.missing_skills.map((s) => (
                          <span key={s} className="tag tag--missing">
                            ✕ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <button
                      className="btn btn-primary w-full"
                      onClick={() => handleSaveJob(selectedJob)}
                    >
                      💾 Save to Tracker
                    </button>
                    <a
                      href={`/assistant?job=${encodeURIComponent(selectedJob.title)}`}
                      className="btn btn-secondary w-full"
                    >
                      🧠 Ask AI About This Job
                    </a>
                    {selectedJob.url && (
                      <a
                        href={selectedJob.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost w-full"
                      >
                        🔗 Apply Externally
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !searched && (
        <div className="empty-state">
          <div className="empty-state__icon animate-float">🔍</div>
          <h3 className="empty-state__title">Search for your next opportunity</h3>
          <p className="empty-state__text">
            Use natural language to describe the job you&apos;re looking for. The AI
            agent will search the web and score each match against your CV.
          </p>
        </div>
      )}
    </div>
  );
}

// Demo fallback jobs
function getDemoJobs(): JobCard[] {
  return [
    {
      title: "Machine Learning Engineer",
      company: "TechCorp Bangladesh",
      location: "Dhaka, Bangladesh",
      description: "Looking for ML Engineer with Python, TensorFlow experience.",
      salary_range: "BDT 80,000 - 120,000/month",
      posted: "3 days ago",
      url: "#",
      source: "demo",
      fit_score: 0.87,
      fit_breakdown: { skills_match: 0.92, experience_match: 0.85, education_match: 0.8, project_match: 0.75 },
      fit_reasoning: "Strong match on ML skills and Python experience. Minor gap in production deployment experience.",
      matched_skills: ["Python", "TensorFlow", "Machine Learning", "Data Analysis"],
      missing_skills: ["Kubernetes", "MLOps"],
    },
    {
      title: "Data Science Intern",
      company: "DataDriven Ltd",
      location: "Dhaka, Bangladesh",
      description: "Internship for data science enthusiasts. Python, pandas, scikit-learn required.",
      salary_range: "BDT 15,000 - 25,000/month",
      posted: "1 day ago",
      url: "#",
      source: "demo",
      fit_score: 0.78,
      fit_breakdown: { skills_match: 0.85, experience_match: 0.7, education_match: 0.75, project_match: 0.8 },
      fit_reasoning: "Good skills match. Experience level aligns well with internship requirements.",
      matched_skills: ["Python", "pandas", "SQL"],
      missing_skills: ["Tableau", "Power BI"],
    },
    {
      title: "Software Engineer - Backend",
      company: "Pathao",
      location: "Dhaka, Bangladesh",
      description: "Build scalable backend systems. Python/Go, PostgreSQL, Docker required.",
      salary_range: "BDT 60,000 - 100,000/month",
      posted: "5 days ago",
      url: "#",
      source: "demo",
      fit_score: 0.65,
      fit_breakdown: { skills_match: 0.7, experience_match: 0.55, education_match: 0.7, project_match: 0.6 },
      fit_reasoning: "Moderate match. Has Python but lacks Go and Kubernetes experience.",
      matched_skills: ["Python", "PostgreSQL", "REST APIs"],
      missing_skills: ["Go", "Kubernetes", "Microservices"],
    },
    {
      title: "Frontend Developer (React)",
      company: "bKash",
      location: "Dhaka, Bangladesh",
      description: "React developer for fintech UI components. React, TypeScript, Next.js required.",
      salary_range: "BDT 50,000 - 80,000/month",
      posted: "2 days ago",
      url: "#",
      source: "demo",
      fit_score: 0.52,
      fit_breakdown: { skills_match: 0.5, experience_match: 0.45, education_match: 0.65, project_match: 0.55 },
      fit_reasoning: "Partial match. Backend-focused profile with limited frontend experience.",
      matched_skills: ["JavaScript", "TypeScript"],
      missing_skills: ["React", "Next.js", "CSS-in-JS"],
    },
  ];
}
