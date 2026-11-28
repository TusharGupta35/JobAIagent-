"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Incorrect password");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") || "/";
      router.push(next.startsWith("/") ? next : "/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="surface-card w-full max-w-md rounded-2xl p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div
            className="mx-auto h-12 w-12 rounded-xl flex items-center justify-center text-white"
            style={{ background: "var(--accent)" }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">JobPilot AI</h1>
          <p className="text-xs text-secondary">
            Enter your secret dashboard password from <code>.env</code> to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              required
              autoFocus
              type={show ? "text" : "password"}
              placeholder="Secret dashboard password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field w-full rounded-xl px-4 py-3 pr-10 text-sm"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:opacity-80"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="accent-btn w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Unlocking..." : "Unlock Dashboard"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
