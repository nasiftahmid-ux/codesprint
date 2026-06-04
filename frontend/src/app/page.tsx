"use client";

import Link from "next/link";

const features = [
  {
    icon: "🔍",
    title: "Job Hunter Agent",
    desc: "AI hunts and scores job opportunities for you using live search, ranked by your CV fit.",
  },
  {
    icon: "🧠",
    title: "AI Assistant",
    desc: "Career advice grounded in YOUR real experience. Readiness checks, skill gaps, and cover letters.",
  },
  {
    icon: "📊",
    title: "Smart Matching",
    desc: "Programmatic fit scoring with weighted formula — skills, experience, education, projects.",
  },
  {
    icon: "📋",
    title: "Track Progress",
    desc: "Kanban board, calendar, to-do lists, and a progress dashboard — all in one place.",
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Hero Section */}
      <section className="landing__hero">
        <div className="landing__badge animate-fade-in-up">
          ✨ Powered by RAG &amp; Agentic AI
        </div>

        <h1 className="landing__title">
          Your AI{" "}
          <span className="text-gradient">Career Co-Pilot</span>
        </h1>

        <p className="landing__subtitle">
          Upload your CV once. Let AI hunt jobs, score your fit, draft
          applications, and build your learning roadmap — all grounded in your
          real experience.
        </p>

        <div className="landing__cta-group">
          <Link href="/login" className="btn btn-primary btn-lg">
            🚀 Get Started — Free
          </Link>
          <a href="#features" className="btn btn-secondary btn-lg">
            Learn More ↓
          </a>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="landing__features">
        <div style={{ textAlign: "center", marginBottom: "var(--space-12)" }}>
          <h2 className="text-h1" style={{ marginBottom: "var(--space-4)" }}>
            Four Pillars, One Platform
          </h2>
          <p className="text-secondary" style={{ maxWidth: 600, margin: "0 auto" }}>
            Everything you need to navigate your career — no more juggling
            between scattered tools.
          </p>
        </div>

        <div className="landing__features-grid stagger-children">
          {features.map((f) => (
            <div key={f.title} className="landing__feature-card animate-fade-in-up">
              <div className="landing__feature-icon">{f.icon}</div>
              <h3 className="landing__feature-title">{f.title}</h3>
              <p className="landing__feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Footer */}
      <section
        style={{
          textAlign: "center",
          padding: "var(--space-16) var(--space-8)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <h2 className="text-h1" style={{ marginBottom: "var(--space-4)" }}>
          Ready to take <span className="text-gradient">control</span>?
        </h2>
        <p
          className="text-secondary"
          style={{ marginBottom: "var(--space-8)", maxWidth: 500, margin: "0 auto var(--space-8)" }}
        >
          Join CareerPilot and let AI do the heavy lifting while you focus on
          what matters — landing your dream role.
        </p>
        <Link href="/login" className="btn btn-primary btn-lg">
          Start Now →
        </Link>
      </section>
    </div>
  );
}
