"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useChat } from "@/lib/chat";
import { Avatar, FormError, Icon, Spinner } from "@/components/ui";

export default function NewGroupPage() {
  const router = useRouter();
  const { actions } = useChat();
  const [step, setStep] = useState(1);
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/users").then((r) => setUsers(r.users)).catch((e) => setError(e.message));
  }, []);

  const shown = useMemo(
    () => (users || []).filter((u) => u.name.toLowerCase().includes(search.trim().toLowerCase())),
    [users, search],
  );
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const pickedUsers = (users || []).filter((u) => picked.includes(u.id));

  async function create(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const conv = await actions.createGroup({ name, description, memberIds: picked });
      router.push(`/chats?c=${conv.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-1 justify-center overflow-y-auto">
      <section className="flex w-full max-w-[560px] flex-col bg-white md:my-8 md:rounded-[20px] md:border md:border-line">
        <div className="flex items-center gap-3 p-5">
          <button className="icon-btn" onClick={() => (step === 2 ? setStep(1) : router.back())} aria-label="Back">
            <Icon name="back" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold">New group</h1>
            <p className="text-[13px] text-muted">{step === 1 ? "Step 1 of 2 · Add members" : "Step 2 of 2 · Name your group"}</p>
          </div>
        </div>

        {step === 1 ? (
          <>
            <div className="px-5 pb-3">
              <label className="flex h-11 items-center gap-2.5 rounded-xl bg-surface px-3.5 text-subtle">
                <Icon name="search" size={18} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search people" aria-label="Search people" className="flex-1 bg-transparent text-sm text-ink outline-none" />
              </label>
            </div>
            {pickedUsers.length > 0 && (
              <div className="flex flex-wrap gap-2 px-5 pb-3">
                {pickedUsers.map((u) => (
                  <button key={u.id} onClick={() => toggle(u.id)} aria-label={`Remove ${u.name}`} className="flex items-center gap-1.5 rounded-full bg-select py-1 pl-1 pr-2.5 text-[13px] font-medium text-ink-rail">
                    <Avatar name={u.name} color={u.avatarColor} size={24} />
                    {u.name.split(" ")[0]} ×
                  </button>
                ))}
              </div>
            )}
            <div className="scroll-thin min-h-[240px] flex-1 overflow-y-auto">
              {!users ? (
                <div className="p-6 text-center"><Spinner /></div>
              ) : shown.length === 0 ? (
                <p className="px-5 py-6 text-sm text-muted">{users.length ? "No one matches." : "No one else has signed up yet."}</p>
              ) : (
                shown.map((u) => (
                  <label key={u.id} className="flex cursor-pointer items-center gap-3 px-5 py-2.5 hover:bg-[#F3F2FB]">
                    <Avatar name={u.name} color={u.avatarColor} size={44} online={u.online} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{u.name}</span>
                      <span className="block truncate text-[13px] text-muted">{u.about}</span>
                    </span>
                    <input type="checkbox" className="h-5 w-5 accent-brand" checked={picked.includes(u.id)} onChange={() => toggle(u.id)} />
                  </label>
                ))
              )}
            </div>
            <div className="border-t border-line p-5">
              <FormError>{error}</FormError>
              <button className="btn-primary w-full" disabled={!picked.length} onClick={() => setStep(2)}>
                Next · {picked.length} selected
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={create} className="flex flex-col gap-4 p-5">
            <label className="label">
              Group name
              <input className="field" required maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend Hikers" />
            </label>
            <label className="label">
              Description (optional)
              <textarea className="field h-auto py-2.5" rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <p className="text-sm text-muted">You’ll be the group admin. Admins can add and remove members.</p>
            <FormError>{error}</FormError>
            <button className="btn-primary" disabled={busy || !name.trim()}>
              {busy ? "Creating…" : `Create group with ${picked.length + 1} people`}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
