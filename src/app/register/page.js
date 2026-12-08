"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell, { AuthTabs } from "@/components/AuthShell";
import { FormError } from "@/components/ui";
import { useAuth, useRedirectIfSignedIn } from "@/lib/auth";

function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const strengthText = ["Too short", "Weak", "Fair", "Good", "Strong"];

export default function RegisterPage() {
  useRedirectIfSignedIn();
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const score = strength(form.password);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Use at least 8 characters for your password.");
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      router.replace("/verify-email");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <AuthTabs active="register" />
      <h2 className="font-display text-[28px] font-semibold">Create your account</h2>
      <p className="mb-6 mt-1.5 text-sm text-muted">It takes less than a minute.</p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="label">
          Display name
          <input className="field" required minLength={2} maxLength={40} autoComplete="name" value={form.name} onChange={set("name")} placeholder="How friends will see you" />
        </label>
        <label className="label">
          Email address
          <input className="field" type="email" required autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </label>
        <label className="label">
          Password
          <input className="field" type="password" required autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="At least 8 characters" />
        </label>
        {form.password && (
          <div>
            <div className="flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1 flex-1 rounded ${i <= score ? (score >= 3 ? "bg-[#15803D]" : "bg-amber") : "bg-line"}`} />
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">Strength: {strengthText[score]}</p>
          </div>
        )}
        <FormError>{error}</FormError>
        <button className="btn-primary" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
