"use client";

import { useState } from "react";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { FormError, Icon } from "@/components/ui";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <Link href="/login" className="mb-5 inline-flex min-h-8 items-center gap-1 text-sm text-[#4B4870] hover:underline">
        <Icon name="back" size={16} /> Back to sign in
      </Link>
      {sent ? (
        <>
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Icon name="mail" size={28} />
          </div>
          <h2 className="font-display text-[28px] font-semibold">Check your inbox</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            If <strong className="text-ink">{email}</strong> has an account, a reset link is on its way. It works once and expires in 30 minutes.
          </p>
          <button type="button" onClick={() => setSent(false)} className="btn-ghost mt-6 w-full">
            Use a different email
          </button>
        </>
      ) : (
        <>
          <h2 className="font-display text-[28px] font-semibold">Reset your password</h2>
          <p className="mb-6 mt-1.5 text-sm leading-relaxed text-muted">Enter the email you signed up with and we’ll send you a reset link.</p>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <label className="label">
              Email address
              <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <FormError>{error}</FormError>
            <button className="btn-primary" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
