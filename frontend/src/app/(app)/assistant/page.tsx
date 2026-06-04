"use client";

import { useState, useRef, useEffect } from "react";
import { api } from "@/lib/api";
import type { ChatSession, ChatMessage } from "@/types";

const QUICK_PROMPTS = [
  "Am I ready for a Data Engineer role?",
  "What skills am I missing for a Google internship?",
  "Build me a 3-month roadmap to become job-ready",
  "Draft a cover letter for a Software Engineer position",
  "Analyze my skill gaps for machine learning roles",
];

export default function AssistantPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamText]);

  const loadSessions = async () => {
    try {
      const res = await api.chat.getSessions();
      setSessions(res.sessions);
      if (res.sessions.length > 0) {
        loadMessages(res.sessions[0].id);
      }
    } catch {
      // Demo mode
    }
  };

  const loadMessages = async (sessionId: string) => {
    setActiveSession(sessionId);
    try {
      const res = await api.chat.getMessages(sessionId);
      setMessages(res.messages);
    } catch {
      setMessages([]);
    }
  };

  const createNewSession = async () => {
    try {
      const res = await api.chat.createSession("New Chat");
      setSessions((prev) => [res.session, ...prev]);
      setActiveSession(res.session.id);
      setMessages([]);
    } catch {
      // Demo fallback — create local session
      const demoSession: ChatSession = {
        id: `demo-${Date.now()}`,
        user_id: "demo",
        title: "New Chat",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setSessions((prev) => [demoSession, ...prev]);
      setActiveSession(demoSession.id);
      setMessages([]);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;
    const userMessage = input.trim();
    setInput("");

    // Add user message to UI
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      session_id: activeSession || "",
      role: "user",
      content: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // Create session if needed
    let sessionId = activeSession;
    if (!sessionId) {
      try {
        const res = await api.chat.createSession(userMessage.slice(0, 50));
        sessionId = res.session.id;
        setActiveSession(sessionId);
        setSessions((prev) => [res.session, ...prev]);
      } catch {
        sessionId = `demo-${Date.now()}`;
        setActiveSession(sessionId);
      }
    }

    // Stream response
    setStreaming(true);
    setStreamText("");

    try {
      let fullText = "";
      for await (const chunk of api.chat.sendMessage(sessionId, userMessage)) {
        fullText += chunk;
        setStreamText(fullText);
      }

      // Add assistant message
      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        session_id: sessionId,
        role: "assistant",
        content: fullText,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setStreamText("");
    } catch {
      // Demo fallback response
      const demoResponse = getDemoResponse(userMessage);
      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        session_id: sessionId,
        role: "assistant",
        content: demoResponse,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setStreamText("");
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Simple markdown-to-HTML (for demo)
  const renderMarkdown = (text: string) => {
    let html = text
      .replace(/^### (.*$)/gm, "<h3>$1</h3>")
      .replace(/^## (.*$)/gm, "<h2>$1</h2>")
      .replace(/^# (.*$)/gm, "<h1>$1</h1>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/`(.*?)`/g, "<code>$1</code>")
      .replace(/^- (.*$)/gm, "<li>$1</li>")
      .replace(/^(\d+)\. (.*$)/gm, "<li>$2</li>")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br/>");
    html = `<p>${html}</p>`;
    // Wrap consecutive <li> in <ul>
    html = html.replace(/(<li>[\s\S]*?<\/li>)+/g, (match) => `<ul>${match}</ul>`);
    return html;
  };

  return (
    <div className="animate-fade-in" style={{ height: "calc(100vh - 64px)" }}>
      <div className="flex" style={{ height: "100%" }}>
        {/* Sessions Sidebar */}
        <div
          style={{
            width: 240,
            borderRight: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
          }}
        >
          <div className="p-4">
            <button
              className="btn btn-primary w-full btn-sm"
              onClick={createNewSession}
            >
              + New Chat
            </button>
          </div>
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "0 var(--space-2)",
            }}
          >
            {sessions.map((s) => (
              <button
                key={s.id}
                className={`sidebar__nav-item ${
                  activeSession === s.id ? "sidebar__nav-item--active" : ""
                }`}
                onClick={() => loadMessages(s.id)}
                style={{ fontSize: "0.857rem" }}
              >
                <span className="sidebar__nav-icon">💬</span>
                <span className="sidebar__nav-label">
                  {s.title || "New Chat"}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex flex-col flex-1" style={{ minWidth: 0 }}>
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <div>
              <h2 className="text-h3">🧠 AI Assistant</h2>
              <p className="text-small text-secondary">
                Grounded in your CV — every answer references your real
                experience
              </p>
            </div>
            <span className="badge badge-primary">📄 CV-RAG Active</span>
          </div>

          {/* Messages */}
          <div className="chat-messages" style={{ padding: "var(--space-6)" }}>
            {messages.length === 0 && !streaming && (
              <div className="empty-state" style={{ padding: "var(--space-12)" }}>
                <div className="empty-state__icon animate-float">🧠</div>
                <h3 className="empty-state__title">
                  Ask me anything about your career
                </h3>
                <p className="empty-state__text">
                  I have full context of your CV. Ask about readiness, skill
                  gaps, roadmaps, or get cover letters drafted.
                </p>
                <div className="chat-quick-prompts" style={{ justifyContent: "center" }}>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      className="chat-quick-prompt"
                      onClick={() => {
                        setInput(prompt);
                        textareaRef.current?.focus();
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-message chat-message--${msg.role}`}
              >
                <div className="chat-message__avatar">
                  {msg.role === "user" ? "👤" : "🚀"}
                </div>
                <div
                  className="chat-message__content"
                  dangerouslySetInnerHTML={
                    msg.role === "assistant"
                      ? { __html: renderMarkdown(msg.content) }
                      : undefined
                  }
                >
                  {msg.role === "user" ? msg.content : undefined}
                </div>
              </div>
            ))}

            {/* Streaming message */}
            {streaming && streamText && (
              <div className="chat-message chat-message--assistant">
                <div className="chat-message__avatar">🚀</div>
                <div
                  className="chat-message__content"
                  dangerouslySetInnerHTML={{
                    __html: renderMarkdown(streamText),
                  }}
                />
              </div>
            )}

            {streaming && !streamText && (
              <div className="chat-message chat-message--assistant">
                <div className="chat-message__avatar">🚀</div>
                <div className="chat-message__content">
                  <span className="animate-pulse">Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area" style={{ padding: "var(--space-4) var(--space-6)" }}>
            <textarea
              ref={textareaRef}
              className="input"
              placeholder="Ask about your career..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              style={{ minHeight: 44, maxHeight: 120, resize: "none" }}
            />
            <button
              className="btn btn-primary"
              onClick={handleSend}
              disabled={!input.trim() || streaming}
            >
              {streaming ? (
                <span className="spinner" style={{ width: 16, height: 16 }} />
              ) : (
                "Send"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function getDemoResponse(query: string): string {
  const q = query.toLowerCase();
  if (q.includes("ready") || q.includes("readiness")) {
    return `## Readiness Verdict: 🟡 Almost Ready\n\n### Strengths\n- **Strong Python skills** demonstrated across multiple projects\n- **Data analysis experience** with pandas, NumPy\n- **Academic foundation** in Computer Science\n\n### Gaps\n- Limited **production deployment** experience\n- No mention of **CI/CD pipelines** or cloud platforms\n- Could strengthen **system design** knowledge\n\n### Recommendation\nYou're close! Focus on deploying one project to production (AWS/GCP) and learn basic Docker + CI/CD. A 2-month focused effort would make you a strong candidate.`;
  }
  if (q.includes("skill") || q.includes("missing") || q.includes("gap")) {
    return `## Skill Gap Analysis\n\nBased on your CV and typical requirements for top tech roles:\n\n| Skill Area | Your Level | Required | Gap |\n|------------|-----------|----------|-----|\n| Python | ✅ Advanced | Advanced | None |\n| ML/AI | ✅ Intermediate | Intermediate | None |\n| System Design | ⚠️ Basic | Intermediate | **Medium** |\n| Cloud (AWS/GCP) | ❌ None | Basic+ | **High** |\n| Docker/K8s | ❌ None | Basic | **High** |\n| SQL | ✅ Intermediate | Intermediate | None |\n\n### Priority Actions\n1. **Cloud fundamentals** — Take AWS Cloud Practitioner course (2 weeks)\n2. **Docker basics** — Containerize one of your projects (1 week)\n3. **System design** — Read "Designing Data-Intensive Applications" chapters 1-4`;
  }
  if (q.includes("roadmap") || q.includes("plan")) {
    return `## 3-Month Career Roadmap 🗺️\n\n### Month 1: Foundation\n- **Week 1-2:** Complete AWS Cloud Practitioner certification\n- **Week 3:** Docker fundamentals + containerize your ML project\n- **Week 4:** Introduction to CI/CD with GitHub Actions\n\n### Month 2: Building\n- **Week 5-6:** Build a full-stack project with deployment pipeline\n- **Week 7:** Learn system design basics (load balancers, caching)\n- **Week 8:** Contribute to an open-source project\n\n### Month 3: Job Ready\n- **Week 9-10:** Practice coding interviews (LeetCode medium)\n- **Week 11:** Mock interviews + refine resume\n- **Week 12:** Apply to 10 target companies\n\n### Resources\n- **Cloud:** AWS Skill Builder (free)\n- **Docker:** Docker's official getting started guide\n- **DSA:** NeetCode.io roadmap`;
  }
  if (q.includes("cover letter") || q.includes("draft")) {
    return `## Cover Letter Draft\n\n---\n\nDear Hiring Manager,\n\nI am writing to express my strong interest in the Software Engineer position at your organization. As a Computer Science student with hands-on experience in Python, machine learning, and data-driven development, I am excited about the opportunity to contribute to your team.\n\nDuring my academic career, I have developed several projects that demonstrate my technical capabilities:\n\n- **Built a machine learning pipeline** for predictive analytics using Python, scikit-learn, and pandas\n- **Developed REST APIs** with FastAPI, handling data processing and model serving\n- **Applied data analysis techniques** to extract actionable insights from complex datasets\n\nI am particularly drawn to this role because it aligns with my passion for building scalable software solutions. My academic foundation in algorithms, data structures, and software engineering principles, combined with my practical project experience, positions me well to make immediate contributions.\n\nI look forward to discussing how my skills and enthusiasm can benefit your team.\n\nBest regards,\n[Your Name]`;
  }
  return `Based on your CV, here's my analysis:\n\n**Your profile shows:**\n- Strong technical foundation in Python and data science\n- Solid academic background in Computer Science\n- Several relevant project experiences\n\n**Key strengths:**\n- Analytical problem-solving skills\n- Programming proficiency\n- Self-driven learning (evidenced by projects)\n\nWould you like me to dive deeper into any specific area? I can provide:\n- Detailed readiness assessments for specific roles\n- Skill gap analysis against industry benchmarks\n- Personalized roadmaps\n- Cover letter drafts`;
}
