"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useAuth, ApiError } from "@/lib/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.body?.detail || "Invalid email or password.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-texture" aria-hidden="true" />

      <div className="login-wrap">
        <div className="login-card">
          <div className="login-brand">
            <span className="brand-mark">GSS</span>
            <span className="login-brand-name">Lafia Online Learning</span>
          </div>

          <h1>Welcome back</h1>
          <p className="login-sub">Sign in with the email and password provided by your school administrator.</p>

          {error && <p className="error">{error}</p>}

          <form onSubmit={handleSubmit}>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gsslafia.edu.ng"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>

        <Link href="/" className="login-back-link">Back to homepage</Link>
      </div>
    </div>
  );
}
