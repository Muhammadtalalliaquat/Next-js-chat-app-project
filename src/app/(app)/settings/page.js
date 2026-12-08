"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Avatar, FormError, Icon } from "@/components/ui";

const SECTIONS = [
  ["profile", "Profile", "Name and about"],
  ["security", "Account and security", "Email and password"],
];

function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [about, setAbout] = useState(user.about);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      const r = await api("/users/me", { method: "PATCH", body: { name, about } });
      setUser(r.user);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
      <div className="flex items-center gap-5">
        <Avatar name={name || user.name} color={user.avatarColor} size={88} />
        <p className="text-sm text-muted">Your initials and colour are shown to people you chat with.</p>
      </div>
      <label className="label">
        Display name
        <input className="field" required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="label">
        About
        <input className="field" maxLength={140} value={about} onChange={(e) => setAbout(e.target.value)} />
      </label>
      <FormError>{error}</FormError>
      <div className="flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-[#15803D]">Saved</span>}
        <button className="btn-primary h-11 text-sm" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function Security() {
  const { user, startSession } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      startSession(await api("/users/me/password", { method: "POST", body: form }));
      setForm({ currentPassword: "", newPassword: "" });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-line bg-white p-6">
        <div className="text-xs font-medium text-subtle">Email</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <span className="text-[15px]">{user.email}</span>
          {user.emailVerified ? (
            <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-xs font-semibold text-[#15803D]">Verified</span>
          ) : (
            <Link href="/verify-email" className="rounded-md bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-text hover:underline">Not verified · verify now</Link>
          )}
        </div>
      </div>
      <form onSubmit={save} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
        <h3 className="font-semibold">Change password</h3>
        <label className="label">
          Current password
          <input className="field" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        </label>
        <label className="label">
          New password
          <input className="field" type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        </label>
        <p className="text-[13px] text-muted">Changing your password signs you out on every other browser.</p>
        <FormError>{error}</FormError>
        <div className="flex items-center justify-end gap-3">
          {saved && <span className="text-sm text-[#15803D]">Password changed</span>}
          <button className="btn-primary h-11 text-sm" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [section, setSection] = useState("profile");

  return (
    <div className="flex min-w-0 flex-1 flex-col md:flex-row">
      <section aria-label="Settings sections" className="flex shrink-0 flex-col border-b border-line bg-white md:w-[320px] md:border-b-0 md:border-r">
        <h1 className="px-5 pt-5 font-display text-[26px] font-bold">Settings</h1>
        <div className="flex items-center gap-3.5 border-b border-line px-5 py-5">
          <Avatar name={user.name} color={user.avatarColor} size={56} />
          <div className="min-w-0">
            <div className="truncate font-semibold">{user.name}</div>
            <div className="truncate text-[13px] text-muted">{user.about}</div>
          </div>
        </div>
        <nav className="py-2">
          {SECTIONS.map(([id, label, hint]) => (
            <button
              key={id}
              onClick={() => setSection(id)}
              aria-current={section === id ? "page" : undefined}
              className={`flex w-full flex-col border-l-[3px] px-5 py-3 text-left ${section === id ? "border-brand bg-select" : "border-transparent hover:bg-[#F3F2FB]"}`}
            >
              <span className="text-[15px] font-semibold">{label}</span>
              <span className="text-[13px] text-muted">{hint}</span>
            </button>
          ))}
        </nav>
        <button
          onClick={() => { logout(); router.replace("/login"); }}
          className="mx-5 my-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#FECACA] text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] md:mt-auto"
        >
          <Icon name="logout" size={18} /> Log out
        </button>
      </section>
      <main className="scroll-thin min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[720px] flex-col gap-4 px-5 py-8">
          <h2 className="font-display text-[28px] font-semibold">{SECTIONS.find((s) => s[0] === section)[1]}</h2>
          {section === "profile" ? <Profile /> : <Security />}
        </div>
      </main>
    </div>
  );
}
