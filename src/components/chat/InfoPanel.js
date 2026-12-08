"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { convColor, convTitle, otherMember, useChat } from "@/lib/chat";
import { lastSeen } from "@/lib/format";
import { Avatar, FormError, Icon, Toggle } from "@/components/ui";

function AddMembers({ conv, onDone }) {
  const { actions } = useChat();
  const [users, setUsers] = useState([]);
  const [picked, setPicked] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/users").then((r) => setUsers(r.users.filter((u) => !conv.members.some((m) => m.id === u.id)))).catch((e) => setError(e.message));
  }, [conv.members]);

  async function save() {
    try {
      await actions.addMembers(conv.id, picked);
      onDone();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="border-t border-line p-4">
      <FormError>{error}</FormError>
      {users.length === 0 ? (
        <p className="text-sm text-muted">Everyone you can add is already here.</p>
      ) : (
        <ul className="max-h-60 overflow-y-auto">
          {users.map((u) => (
            <li key={u.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 hover:bg-surface">
                <Avatar name={u.name} color={u.avatarColor} size={36} />
                <span className="flex-1 text-sm font-medium">{u.name}</span>
                <input type="checkbox" className="h-5 w-5 accent-brand" checked={picked.includes(u.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, u.id] : picked.filter((x) => x !== u.id))} />
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <button className="btn-ghost h-10 flex-1" onClick={onDone}>Cancel</button>
        <button className="btn-primary h-10 flex-1 text-sm" disabled={!picked.length} onClick={save}>Add {picked.length || ""}</button>
      </div>
    </div>
  );
}

export default function InfoPanel({ conv, onClose, onLeft }) {
  const { meId, online, actions } = useChat();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const title = convTitle(conv, meId);
  const other = conv.type === "direct" ? otherMember(conv, meId) : null;
  const isAdmin = conv.myRole === "admin";

  const run = (fn) => async (...args) => {
    setError("");
    try {
      await fn(...args);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <aside aria-label="Chat details" className="scroll-thin absolute inset-0 z-20 flex w-full flex-col overflow-y-auto border-l border-line bg-white lg:static lg:w-[320px] lg:shrink-0">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-line px-5">
        <h2 className="font-semibold">{conv.type === "group" ? "Group info" : "Contact info"}</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close details">
          <Icon name="close" />
        </button>
      </div>
      <div className="flex flex-col items-center gap-1.5 border-b-8 border-surface px-5 py-6 text-center">
        <Avatar name={title} color={convColor(conv, meId)} size={96} square={conv.type === "group"} />
        <div className="mt-2 font-display text-xl font-semibold">{title}</div>
        <div className="text-[13px] text-muted">
          {other ? (online[other.id] ? "online" : lastSeen(other.lastSeenAt)) : `Group · ${conv.members.length} members`}
        </div>
      </div>
      <div className="border-b-8 border-surface px-5 py-4">
        <div className="text-xs font-medium text-subtle">{conv.type === "group" ? "Description" : "About"}</div>
        <div className="mt-1 text-sm">{(other ? other.about : conv.description) || "No description"}</div>
      </div>

      {conv.type === "group" && (
        <div className="border-b-8 border-surface">
          <div className="flex items-center justify-between px-5 pt-4">
            <h3 className="text-sm font-semibold">{conv.members.length} members</h3>
            {isAdmin && !adding && (
              <button className="min-h-8 text-sm font-medium text-brand" onClick={() => setAdding(true)}>+ Add</button>
            )}
          </div>
          {adding && <AddMembers conv={conv} onDone={() => setAdding(false)} />}
          <ul className="py-2">
            {conv.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-5 py-2">
                <Avatar name={m.name} color={m.avatarColor} size={38} online={!!online[m.id]} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.id === meId ? "You" : m.name}</span>
                  <span className="block truncate text-xs text-muted">{m.about}</span>
                </span>
                {m.role === "admin" && <span className="rounded-md bg-[#FDE68A] px-2 py-0.5 text-xs font-semibold text-ink-rail">Admin</span>}
                {isAdmin && m.id !== meId && (
                  <button
                    className="text-xs text-[#B91C1C] hover:underline"
                    onClick={run(() => window.confirm(`Remove ${m.name} from the group?`) && api(`/conversations/${conv.id}/members/${m.id}`, { method: "DELETE" }))}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="px-5 py-2">
        <FormError>{error}</FormError>
        <Toggle label="Mute notifications" checked={conv.muted} onChange={run((v) => actions.setPrefs(conv.id, { muted: v }))} />
        <Toggle label="Pin to top" checked={conv.pinned} onChange={run((v) => actions.setPrefs(conv.id, { pinned: v }))} />
        {conv.type === "group" && (
          <button
            className="mt-2 w-full py-3 text-left text-sm text-[#B91C1C]"
            onClick={run(async () => {
              if (!window.confirm(`Leave ${title}? You'll stop receiving its messages.`)) return;
              await actions.leave(conv.id);
              onLeft();
            })}
          >
            Exit group
          </button>
        )}
      </div>
    </aside>
  );
}
