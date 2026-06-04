"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import type { CVProfile, CVSection } from "@/types";

const SECTION_ICONS: Record<string, string> = {
  summary: "📝",
  education: "🎓",
  experience: "💼",
  skills: "🛠️",
  projects: "🚀",
};

const SECTION_LABELS: Record<string, string> = {
  summary: "Professional Summary",
  education: "Education",
  experience: "Work Experience",
  skills: "Skills & Technologies",
  projects: "Projects",
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<CVProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState(0);
  const [activeTab, setActiveTab] = useState("summary");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await api.cv.getProfile() as CVProfile;
      setProfile(res);
    } catch {
      // Demo profile
      setProfile(getDemoProfile());
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file: File) => {
    if (!file) return;
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(file.type)) {
      alert("Please upload a PDF or DOCX file");
      return;
    }

    setUploading(true);
    setUploadStep(1);

    // Simulate processing steps for visual feedback
    const steps = [
      { step: 1, delay: 0 },
      { step: 2, delay: 1500 },
      { step: 3, delay: 3000 },
      { step: 4, delay: 5000 },
    ];
    steps.forEach(({ step, delay }) => {
      setTimeout(() => setUploadStep(step), delay);
    });

    try {
      await api.cv.upload(file);
      // Poll for completion
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const status = await api.cv.getStatus();
          if (status.status === "ready" || attempts > 20) {
            clearInterval(poll);
            setUploadStep(5);
            setTimeout(() => {
              setUploading(false);
              loadProfile();
            }, 1000);
          }
        } catch {
          if (attempts > 10) {
            clearInterval(poll);
            setUploading(false);
            loadProfile();
          }
        }
      }, 2000);
    } catch {
      // Demo: simulate success
      setTimeout(() => {
        setUploadStep(5);
        setTimeout(() => {
          setUploading(false);
          setProfile(getDemoProfile());
        }, 1000);
      }, 3000);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const getSectionContent = (type: string): string => {
    if (!profile) return "";
    const section = profile.sections?.find((s: CVSection) => s.section_type === type);
    if (section) return section.content;
    if (profile.profile?.cv_parsed_json) {
      return (profile.profile.cv_parsed_json as Record<string, string>)[type] || "";
    }
    return "";
  };

  const renderSkillTags = (content: string) => {
    const skills = content
      .split(/[,;\n•\-\|\/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length < 50);

    return (
      <div className="tag-cloud">
        {skills.map((skill, i) => (
          <span key={i} className="tag">
            {skill}
          </span>
        ))}
      </div>
    );
  };

  const processingSteps = [
    { label: "Uploading file...", icon: "📤" },
    { label: "Extracting text...", icon: "📄" },
    { label: "Detecting sections with AI...", icon: "🧠" },
    { label: "Generating embeddings...", icon: "🔢" },
    { label: "Done! ✅", icon: "✅" },
  ];

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div className="skeleton" style={{ height: 140, borderRadius: "var(--radius-xl)", marginBottom: "var(--space-6)" }} />
        <div className="skeleton" style={{ height: 40, borderRadius: "var(--radius-md)", marginBottom: "var(--space-6)", width: "60%" }} />
        <div className="skeleton" style={{ height: 300, borderRadius: "var(--radius-lg)" }} />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Upload / Processing State */}
      {uploading ? (
        <div style={{ maxWidth: 500, margin: "var(--space-16) auto", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "var(--space-6)" }} className="animate-float">
            🚀
          </div>
          <h2 className="text-h2 mb-4">Processing your CV</h2>
          <p className="text-secondary mb-8">
            Our AI is analyzing your resume and building your profile...
          </p>
          <div className="processing-steps">
            {processingSteps.map((step, i) => (
              <div
                key={i}
                className={`processing-step ${
                  i + 1 < uploadStep
                    ? "processing-step--done"
                    : i + 1 === uploadStep
                    ? "processing-step--active"
                    : "processing-step--pending"
                }`}
              >
                {i + 1 < uploadStep ? (
                  "✅"
                ) : i + 1 === uploadStep ? (
                  <span className="spinner" style={{ width: 16, height: 16 }} />
                ) : (
                  "⏳"
                )}
                {step.label}
              </div>
            ))}
          </div>
        </div>
      ) : !profile?.sections?.length && !profile?.profile?.cv_parsed_json ? (
        /* No CV Uploaded State */
        <div>
          <div className="page-header">
            <h1 className="page-header__title">👤 Your Profile</h1>
            <p className="page-header__subtitle">Upload your CV to get started</p>
          </div>
          <div
            className={`upload-zone ${dragActive ? "upload-zone--active" : ""}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={() => setDragActive(false)}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
            <div className="upload-zone__icon">📄</div>
            <div className="upload-zone__text">
              Drop your CV here or click to browse
            </div>
            <div className="upload-zone__subtext">
              Supports PDF and DOCX files
            </div>
          </div>
        </div>
      ) : (
        /* Profile View */
        <div>
          {/* Profile Header */}
          <div className="profile-header">
            <div className="profile-header__avatar">
              {(profile?.profile?.full_name || "U")[0].toUpperCase()}
            </div>
            <div className="profile-header__info">
              <h1 className="profile-header__name">
                {profile?.profile?.full_name || "User"}
              </h1>
              <p className="profile-header__email">
                {profile?.profile?.email || "user@example.com"}
              </p>
              <div className="profile-header__meta">
                {profile?.profile?.cv_filename && (
                  <span>📄 {profile.profile.cv_filename}</span>
                )}
                {profile?.profile?.cv_uploaded_at && (
                  <span>
                    🕐 Uploaded{" "}
                    {new Date(profile.profile.cv_uploaded_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              📤 Re-upload CV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
          </div>

          {/* Section Tabs */}
          <div className="tabs">
            {Object.keys(SECTION_LABELS).map((key) => (
              <button
                key={key}
                className={`tab ${activeTab === key ? "tab--active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {SECTION_ICONS[key]} {SECTION_LABELS[key]}
              </button>
            ))}
          </div>

          {/* Section Content */}
          <div className="profile-section animate-fade-in" key={activeTab}>
            <h2 className="profile-section__title">
              {SECTION_ICONS[activeTab]} {SECTION_LABELS[activeTab]}
            </h2>
            {getSectionContent(activeTab) ? (
              activeTab === "skills" ? (
                renderSkillTags(getSectionContent(activeTab))
              ) : (
                <div
                  style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.8,
                    color: "var(--text-secondary)",
                  }}
                >
                  {getSectionContent(activeTab)}
                </div>
              )
            ) : (
              <p className="text-muted" style={{ fontStyle: "italic" }}>
                No {SECTION_LABELS[activeTab].toLowerCase()} data found in your CV.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getDemoProfile(): CVProfile {
  return {
    profile: {
      id: "demo",
      full_name: "Nasif Ahmed",
      email: "nasif@example.com",
      cv_filename: "Nasif_Ahmed_CV.pdf",
      cv_uploaded_at: new Date().toISOString(),
      cv_parsed_json: {
        summary: "Computer Science undergraduate with strong interest in Machine Learning, Data Science, and Full-Stack Development. Experienced in building end-to-end projects with Python, JavaScript, and modern frameworks. Passionate about solving real-world problems with AI.",
        education: "Bachelor of Science in Computer Science & Engineering\nIslamic University of Technology (IUT)\nExpected Graduation: 2027\nCGPA: 3.65/4.00\n\nRelevant Coursework: Data Structures & Algorithms, Machine Learning, Database Systems, Software Engineering, Computer Networks, Operating Systems",
        experience: "Teaching Assistant — Data Structures & Algorithms\nIslamic University of Technology | Jan 2025 - Present\n• Assisted 60+ students with lab assignments and coding problems\n• Created tutorial materials on graph algorithms and dynamic programming\n\nSoftware Engineering Intern\nTechStartup BD | Summer 2025\n• Built REST APIs using FastAPI and PostgreSQL\n• Implemented user authentication and authorization\n• Contributed to CI/CD pipeline with GitHub Actions",
        skills: "Python, JavaScript, TypeScript, C++, Java, SQL, React, Next.js, FastAPI, Node.js, PostgreSQL, MongoDB, Git, Docker, TensorFlow, PyTorch, scikit-learn, pandas, NumPy, Linux, AWS (basic), REST APIs, HTML/CSS",
        projects: "Sentiment Analysis Dashboard\n• Built NLP pipeline for social media sentiment analysis\n• Used BERT fine-tuning with 92% accuracy\n• Stack: Python, PyTorch, FastAPI, React\n\nStudent Management System\n• Full-stack CRUD application with role-based access\n• Stack: Next.js, PostgreSQL, Prisma ORM\n• Deployed on Vercel + Railway\n\nAlgorithm Visualizer\n• Interactive web tool for visualizing sorting and graph algorithms\n• Built with vanilla JavaScript and Canvas API\n• 500+ GitHub stars",
      },
      onboarding_complete: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    sections: [],
  };
}
