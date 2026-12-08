"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { convColor, convTitle, otherMember, sortConversations, useChat } from "@/lib/chat";
import { shortTime } from "@/lib/format";
import { kindLabel } from "@/lib/files";
import { Avatar, FormError, Icon, Spinner } from "@/components/ui";

const FILTERS = ["All", "Unread", "Groups", "Pinned"];

function preview(conv, meId, typingIds) {
  if (typingIds.length) {
    if (conv.type === "direct") return { text: "typing…", typing: true };
    const names = typingIds.map((id) => conv.members.find((m) => m.id === id)?.name.split(" ")[0]).filter(Boolean);
    return { text: `${names.join(", ")} ${names.length > 1 ? "are" : "is"} typing…`, typing: true };
  }
  const m = conv.lastMessage;
  if (!m) return { text: conv.type === "group" ? "Group created" : "Say hello 👋" };
  if (m.deletedAt) return { text: "Message deleted", italic: true };
  const who = m.senderId === meId ? "You: " : conv.type === "group" ? `${conv.members.find((x) => x.id === m.senderId)?.name.split(" ")[0] ?? "Someone"}: ` : "";
  return { text: who + (m.body || kindLabel(m.attachment)) };
}

function NewChat({ onClose, onOpen }) {
  const { actions } = useChat();
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/users?search=${encodeURIComponent(search)}`)
        .then((r) => setUsers(r.users))
        .catch((err) => setError(err.message));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  async function open(userId) {
    try {
      const conv = await actions.openDirect(userId);
      onOpen(conv.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 px-5 pb-3 pt-5">
        <button className="icon-btn" onClick={onClose} aria-label="Back to chats">
          <Icon name="back" />
        </button>
        <h1 className="font-display text-[22px] font-bold">New chat</h1>
      </div>
      <div className="px-5 pb-3">
        <label className="flex h-11 items-center gap-2.5 rounded-xl bg-surface px-3.5 text-subtle">
          <Icon name="search" size={18} />
          <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email" aria-label="Search people" className="flex-1 bg-transparent text-sm text-ink outline-none" />
        </label>
      </div>
      <Link href="/groups/new" className="mx-5 mb-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-select">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white">
          <Icon name="group" />
        </span>
        <span className="font-semibold">New group</span>
      </Link>
      <div className="px-5 pb-1 pt-2 text-xs font-semibold tracking-wide text-subtle">PEOPLE ON MURMUR</div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="px-5"><FormError>{error}</FormError></div>
        {!users ? (
          <div className="p-6 text-center"><Spinner /></div>
        ) : users.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted">{search ? "No one matches that search." : "No one else has joined yet. Invite a friend to sign up."}</p>
        ) : (
          users.map((u) => (
            <button key={u.id} onClick={() => open(u.id)} className="flex w-full items-center gap-3 px-5 py-2.5 text-left hover:bg-[#F3F2FB]">
              <Avatar name={u.name} color={u.avatarColor} size={44} online={u.online} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{u.name}</span>
                <span className="block truncate text-[13px] text-muted">{u.about}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </>
  );
}

export default function ChatList({ activeId, onSelect, className = "" }) {
  const { conversations, loaded, meId, online, typing } = useChat();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [composing, setComposing] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortConversations(Object.values(conversations)).filter((c) => {
      if (filter === "Unread" && !c.unreadCount) return false;
      if (filter === "Groups" && c.type !== "group") return false;
      if (filter === "Pinned" && !c.pinned) return false;
      return !q || convTitle(c, meId).toLowerCase().includes(q);
    });
  }, [conversations, query, filter, meId]);

  return (
    <section aria-label="Chat list" className={`flex min-h-0 w-full shrink-0 flex-col border-r border-line bg-white md:w-[360px] ${className}`}>
      {composing ? (
        <NewChat onClose={() => setComposing(false)} onOpen={(id) => { setComposing(false); onSelect(id); }} />
      ) : (
        <>
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <h1 className="font-display text-[26px] font-bold">Chats</h1>
            <button className="icon-btn" onClick={() => setComposing(true)} aria-label="New chat" title="New chat">
              <Icon name="edit" />
            </button>
          </div>
          <div className="px-5 pb-3">
            <label className="flex h-11 items-center gap-2.5 rounded-xl bg-surface px-3.5 text-subtle">
              <Icon name="search" size={18} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chats" aria-label="Search chats" className="flex-1 bg-transparent text-sm text-ink outline-none" />
            </label>
          </div>
          <div role="group" aria-label="Filter chats" className="flex flex-wrap gap-2 px-5 pb-3">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`min-h-8 rounded-full border px-3.5 text-[13px] font-medium ${filter === f ? "border-ink-rail bg-ink-rail text-white" : "border-line bg-white text-[#4B4870] hover:bg-surface"}`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
            {!loaded ? (
              <div className="p-6 text-center"><Spinner /></div>
            ) : list.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-muted">
                {Object.keys(conversations).length ? "No chats match." : (
                  <>
                    <p>No chats yet.</p>
                    <button onClick={() => setComposing(true)} className="btn-primary mt-4 h-11 text-sm">Start a chat</button>
                  </>
                )}
              </div>
            ) : (
              list.map((c) => {
                const on = c.id === activeId;
                const p = preview(c, meId, Object.keys(typing[c.id] || {}).filter((id) => id !== meId));
                const unread = c.unreadCount > 0 && !on;
                return (
                  <button
                    key={c.id}
                    onClick={() => onSelect(c.id)}
                    aria-current={on ? "true" : undefined}
                    className={`flex w-full items-center gap-3 px-5 py-3 text-left ${on ? "bg-select" : "hover:bg-[#F3F2FB]"}`}
                  >
                    <Avatar name={convTitle(c, meId)} color={convColor(c, meId)} online={c.type === "direct" && online[otherMember(c, meId)?.id]} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold">{convTitle(c, meId)}</span>
                        <span className={`shrink-0 text-xs ${unread && !c.muted ? "font-medium text-amber-text" : "text-subtle"}`}>
                          {shortTime(c.lastMessage?.createdAt || c.createdAt)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={`truncate text-[13px] ${p.typing ? "font-medium text-[#15803D]" : "text-muted"} ${p.italic ? "italic" : ""}`}>
                          {p.text}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-subtle">
                          {c.muted && <span className="text-[11px]" title="Muted">muted</span>}
                          {c.pinned && <Icon name="pin" size={14} />}
                          {unread && (
                            <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${c.muted ? "bg-[#CFCDE3] text-ink" : "bg-amber text-ink-rail"}`}>
                              {c.unreadCount}
                            </span>
                          )}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </section>
  );
}
