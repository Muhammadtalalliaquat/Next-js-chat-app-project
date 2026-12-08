"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { FormError, Icon } from "@/components/ui";
import { api } from "@/lib/api";

function ResetForm() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don’t match.");
    setBusy(true);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <>
        <h2 className="font-display text-[28px] font-semibold">Link is incomplete</h2>
        <p className="mt-1.5 text-sm text-muted">Open the link from your email again, or request a new one.</p>
        <Link href="/forgot-password" className="btn-primary mt-6 w-full">Request a new link</Link>
      </>
    );
  }

  if (done) {
    return (
      <>
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
          <Icon name="check" size={28} />
        </div>
        <h2 className="font-display text-[28px] font-semibold">Password updated</h2>
        <p className="mt-1.5 text-sm text-muted">You’ve been signed out everywhere else. Sign in with your new password.</p>
        <Link href="/login" className="btn-primary mt-6 w-full">Sign in</Link>
      </>
    );
  }

  return (
    <>
      <h2 className="font-display text-[28px] font-semibold">Choose a new password</h2>
      <p className="mb-6 mt-1.5 text-sm text-muted">You’ll be signed out of your other devices.</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="label">
          New password
          <input className="field" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label className="label">
          Confirm new password
          <input className="field" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <FormError>{error}</FormError>
        <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
