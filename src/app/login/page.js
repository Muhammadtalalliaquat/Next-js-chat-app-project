"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell, { AuthTabs } from "@/components/AuthShell";
import { FormError } from "@/components/ui";
import { useAuth, useRedirectIfSignedIn } from "@/lib/auth";

export default function LoginPage() {
  useRedirectIfSignedIn();
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      router.replace("/chats");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <AuthTabs active="login" />
      <h2 className="font-display text-[28px] font-semibold">Welcome back</h2>
      <p className="mb-6 mt-1.5 text-sm text-muted">Sign in to pick up where you left off.</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="label">
          Email address
          <input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <label className="label">
          <span className="flex justify-between">
            Password
            <Link href="/forgot-password" className="font-medium text-brand hover:underline">
              Forgot password?
            </Link>
          </span>
          <input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <FormError>{error}</FormError>
        <button className="btn-primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}
