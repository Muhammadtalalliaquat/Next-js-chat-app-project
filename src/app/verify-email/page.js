"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { FormError, Icon, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function VerifyEmailPage() {
  const { user, ready, setUser } = useAuth();
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const inputs = useRef([]);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (user.emailVerified) router.replace("/chats");
  }, [ready, user, router]);

  function setDigit(i, value) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      // Pasted the whole code.
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      inputs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { user: updated } = await api("/auth/verify-email", { method: "POST", body: { code: digits.join("") } });
      setUser(updated);
      router.replace("/chats");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      await api("/auth/resend-verification", { method: "POST" });
      setNote("A new code is on its way.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!ready || !user) {
    return (
      <AuthShell>
        <Spinner />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-soft text-amber-text">
        <Icon name="shield" size={28} />
      </div>
      <h2 className="font-display text-[28px] font-semibold">Verify your email</h2>
      <p className="mb-6 mt-1.5 text-sm leading-relaxed text-muted">
        We sent a 6-digit code to <strong className="text-ink">{user.email}</strong>. It expires in 30 minutes.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-6 gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              aria-label={`Digit ${i + 1}`}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && inputs.current[i - 1]?.focus()}
              className="field h-[54px] min-w-0 px-0 text-center text-[22px] font-semibold"
            />
          ))}
        </div>
        <FormError>{error}</FormError>
        {note && <p className="text-sm text-[#15803D]">{note}</p>}
        <button className="btn-primary" disabled={busy || digits.join("").length !== 6}>
          {busy ? "Verifying…" : "Verify and continue"}
        </button>
      </form>
      <div className="mt-5 flex justify-between text-[13px]">
        <button type="button" onClick={resend} className="font-medium text-brand hover:underline">
          Resend code
        </button>
        <Link href="/chats" className="text-muted hover:underline">
          Skip for now
        </Link>
      </div>
    </AuthShell>
  );
}
