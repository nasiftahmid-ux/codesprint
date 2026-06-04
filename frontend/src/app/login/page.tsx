"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let result: { session?: { access_token: string } } & Record<string, unknown>;
      if (isSignUp) {
        result = await api.auth.signup({ email, password, full_name: fullName }) as typeof result;
      } else {
        result = await api.auth.login({ email, password }) as typeof result;
      }
      // Store session
      if (result.session) {
        localStorage.setItem("careerpilot_session", JSON.stringify(result.session));
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  // Demo login — for hackathon demo purposes
  const handleDemoLogin = () => {
    // Set a mock session for demo
    localStorage.setItem(
      "careerpilot_session",
      JSON.stringify({
        access_token: "demo_token",
        user: { id: "demo", email: "demo@careerpilot.ai", full_name: "Demo User" },
      })
    );
    router.push("/dashboard");
  };

  return (
    <div className="auth-page">
      {/* Left Panel — Branding */}
      <div className="auth-page__left">
        <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
          <div
            style={{
              fontSize: "3rem",
              marginBottom: "var(--space-6)",
              animation: "float 3s ease-in-out infinite",
            }}
          >
            🚀
          </div>
          <h1 className="text-h1" style={{ marginBottom: "var(--space-3)" }}>
            Career<span className="text-gradient">Pilot</span>
          </h1>
          <p className="text-secondary" style={{ maxWidth: 320 }}>
            Your AI-powered career co-pilot. Upload your CV and let AI work for
            you.
          </p>
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="auth-page__right">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2 className="auth-form__title">
            {isSignUp ? "Create Account" : "Welcome Back"}
          </h2>
          <p className="auth-form__subtitle">
            {isSignUp
              ? "Sign up to start your career journey"
              : "Sign in to continue"}
          </p>

          {/* Google OAuth Button */}
          <button
            type="button"
            className="google-btn"
            onClick={handleDemoLogin}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
                fill="#4285F4"
              />
              <path
                d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"
                fill="#34A853"
              />
              <path
                d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
                fill="#FBBC05"
              />
              <path
                d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
                fill="#EA4335"
              />
            </svg>
            Continue with Google
          </button>

          <div className="auth-divider">or continue with email</div>

          {error && (
            <div
              style={{
                padding: "var(--space-3) var(--space-4)",
                background: "var(--danger-muted)",
                border: "1px solid var(--danger)",
                borderRadius: "var(--radius-md)",
                color: "var(--danger)",
                fontSize: "0.857rem",
                marginBottom: "var(--space-4)",
              }}
            >
              {error}
            </div>
          )}

          {isSignUp && (
            <div style={{ marginBottom: "var(--space-4)" }}>
              <label
                className="text-small text-secondary"
                style={{ display: "block", marginBottom: "var(--space-2)" }}
              >
                Full Name
              </label>
              <input
                className="input"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div style={{ marginBottom: "var(--space-4)" }}>
            <label
              className="text-small text-secondary"
              style={{ display: "block", marginBottom: "var(--space-2)" }}
            >
              Email
            </label>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: "var(--space-6)" }}>
            <label
              className="text-small text-secondary"
              style={{ display: "block", marginBottom: "var(--space-2)" }}
            >
              Password
            </label>
            <input
              className="input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
            style={{ marginBottom: "var(--space-4)" }}
          >
            {loading ? (
              <span className="spinner" />
            ) : isSignUp ? (
              "Create Account"
            ) : (
              "Sign In"
            )}
          </button>

          <p
            className="text-small"
            style={{ textAlign: "center", color: "var(--text-secondary)" }}
          >
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError("");
              }}
              style={{
                color: "var(--accent-primary)",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--font-sans)",
                fontSize: "inherit",
              }}
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
