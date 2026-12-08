"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { convColor, convTitle, messageStatus, otherMember, useChat } from "@/lib/chat";
import { clockTime, dayLabel, lastSeen } from "@/lib/format";
import { ACCEPT, checkFile, formatSize, kindLabel } from "@/lib/files";
import { Avatar, Icon, Spinner } from "@/components/ui";
import { AttachmentView, Lightbox } from "./Attachment";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function Ticks({ status }) {
  if (status === "sending") return <span className="text-[11px]" aria-label="Sending">🕓</span>;
  const double = status !== "sent";
  return (
    <svg width="16" height="11" viewBox="0 0 26 16" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={status} className={status === "seen" ? "stroke-[#FCD34D]" : "stroke-white/80"}>
      <path d="m1 8 5 5 9-11" />
      {double && <path d="m11 13 1 0 9-11" />}
    </svg>
  );
}

const previewText = (m) => m.body || kindLabel(m.attachment);

function Bubble({ msg, mine, conv, meId, showName, onReply, onOpenImage }) {
  const { actions } = useChat();
  const [picker, setPicker] = useState(false);
  const sender = conv.members.find((m) => m.id === msg.senderId);
  const replyName = msg.replyTo ? (msg.replyTo.senderId === meId ? "You" : conv.members.find((m) => m.id === msg.replyTo.senderId)?.name || "Someone") : null;
  const myReaction = msg.reactions.find((r) => r.userId === meId)?.emoji;
  const grouped = msg.reactions.reduce((acc, r) => ({ ...acc, [r.emoji]: (acc[r.emoji] || 0) + 1 }), {});
  const deleted = !!msg.deletedAt;
  const status = mine ? messageStatus(msg, conv, meId) : null;
  const canAct = !deleted && !msg.pending && !msg.failed;

  return (
    <div className={`group flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[min(75%,560px)] flex-col ${mine ? "items-end" : "items-start"}`}>
        <div className="relative flex items-center gap-1">
          {canAct && (
            <div className={`flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 ${mine ? "order-first" : "order-last"}`}>
              <button className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-white" onClick={() => onReply(msg)} aria-label="Reply">
                <Icon name="reply" size={16} />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-white" onClick={() => setPicker((p) => !p)} aria-label="React" aria-expanded={picker}>
                <Icon name="smile" size={16} />
              </button>
              {mine && (
                <button
                  className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-white hover:text-[#B91C1C]"
                  onClick={() => window.confirm("Delete this message for everyone?") && actions.remove(msg.id)}
                  aria-label="Delete message"
                >
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
          )}
          {picker && (
            <div className={`absolute bottom-full z-10 mb-1 flex gap-0.5 rounded-full border border-line bg-white p-1 shadow-lg ${mine ? "right-0" : "left-0"}`}>
              {QUICK_REACTIONS.map((e) => (
                <button
                  key={e}
                  onClick={() => { actions.react(msg.id, myReaction === e ? null : e); setPicker(false); }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-surface ${myReaction === e ? "bg-select" : ""}`}
                  aria-label={`React with ${e}`}
                >
                  {e}
                </button>
              ))}
            </div>
          )}
          <div
            className={`rounded-[14px] px-3 py-2 shadow-[0_1px_1px_rgba(30,27,75,.06)] ${
              mine ? "rounded-tr-[4px] bg-brand text-white" : "rounded-tl-[4px] bg-white text-ink"
            } ${msg.failed ? "opacity-70" : ""}`}
          >
            {showName && !mine && <div className="mb-0.5 text-[13px] font-semibold" style={{ color: sender?.avatarColor }}>{sender?.name || "Former member"}</div>}
            {msg.replyTo && !deleted && (
              <div className={`mb-1.5 rounded-lg border-l-[3px] px-2.5 py-1.5 text-xs ${mine ? "border-[#FDE68A] bg-white/15" : "border-brand bg-brand-soft"}`}>
                <div className={`font-semibold ${mine ? "text-[#FDE68A]" : "text-brand"}`}>{replyName}</div>
                <div className="line-clamp-2 opacity-90">{msg.replyTo.deleted ? "Message deleted" : previewText(msg.replyTo)}</div>
              </div>
            )}
            {deleted ? (
              <p className={`text-sm italic ${mine ? "text-white/80" : "text-muted"}`}>This message was deleted</p>
            ) : (
              <>
                {msg.attachment && <AttachmentView msg={msg} mine={mine} onOpenImage={() => onOpenImage(msg)} />}
                {msg.body && <p className="whitespace-pre-wrap break-words text-sm leading-[1.45]">{msg.body}</p>}
              </>
            )}
            <div className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] ${mine ? "text-white/80" : "text-subtle"}`}>
              <time dateTime={msg.createdAt}>{clockTime(msg.createdAt)}</time>
              {mine && !msg.failed && !deleted && <Ticks status={status} />}
            </div>
          </div>
        </div>
        {Object.keys(grouped).length > 0 && (
          <div className="-mt-1.5 flex gap-1 px-2">
            {Object.entries(grouped).map(([e, n]) => (
              <button key={e} onClick={() => actions.react(msg.id, myReaction === e ? null : e)} className={`rounded-full border px-2 text-xs ${myReaction === e ? "border-brand bg-select" : "border-line bg-white"}`} aria-label={`${e} ${n}`}>
                {e} {n > 1 ? n : ""}
              </button>
            ))}
          </div>
        )}
        {msg.failed && (
          <div className="mt-1 flex items-center gap-2 text-xs text-[#B91C1C]">
            Not sent: {msg.failed}
            <button className="font-semibold underline" onClick={() => actions.retry(msg)}>Retry</button>
            <button className="text-muted underline" onClick={() => actions.discard(msg)}>Discard</button>
          </div>
        )}
      </div>
    </div>
  );
}

// A file picked, pasted or dropped, waiting to be sent with an optional caption.
function StagedFile({ staged, onRemove }) {
  return (
    <div className="flex items-center gap-3 px-5 pt-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-line bg-surface p-2">
        {staged.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview from the picked file
          <img src={staged.preview} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-brand text-white">
            <Icon name="file" />
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{staged.file.name}</div>
          <div className="text-xs text-muted">{formatSize(staged.file.size)} · add a caption or press Enter to send</div>
        </div>
      </div>
      <button className="icon-btn h-9 w-9" onClick={onRemove} aria-label="Remove file">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

function Composer({ conv, replyTo, onCancelReply, staged, onStage, fileError }) {
  const { actions, meId } = useChat();
  const [text, setText] = useState("");
  const ref = useRef(null);
  const fileInput = useRef(null);
  const typingRef = useRef({ on: false, timer: null, last: 0 });

  useEffect(() => {
    ref.current?.focus();
  }, [conv.id, replyTo]);

  useEffect(() => {
    const t = typingRef.current;
    return () => {
      clearTimeout(t.timer);
      if (t.on) actions.typing(conv.id, false);
      t.on = false;
    };
  }, [conv.id, actions]);

  function onChange(e) {
    setText(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
    const t = typingRef.current;
    const now = Date.now();
    if (!t.on || now - t.last > 3000) {
      actions.typing(conv.id, true);
      t.on = true;
      t.last = now;
    }
    clearTimeout(t.timer);
    t.timer = setTimeout(() => {
      actions.typing(conv.id, false);
      t.on = false;
    }, 2500);
  }

  function send() {
    const body = text.trim();
    if (!body && !staged) return;
    actions.send(conv.id, body, replyTo, staged?.file);
    onStage(null);
    setText("");
    onCancelReply();
    const t = typingRef.current;
    clearTimeout(t.timer);
    if (t.on) actions.typing(conv.id, false);
    t.on = false;
    if (ref.current) ref.current.style.height = "auto";
  }

  const replyName = replyTo && (replyTo.senderId === meId ? "yourself" : conv.members.find((m) => m.id === replyTo.senderId)?.name);

  return (
    <div className="shrink-0 border-t border-line bg-white">
      {replyTo && (
        <div className="flex items-center gap-2.5 px-5 pt-2.5">
          <div className="min-w-0 flex-1 rounded-lg border-l-[3px] border-brand bg-brand-soft px-2.5 py-1.5 text-xs">
            <div className="font-semibold text-brand">Replying to {replyName}</div>
            <div className="truncate text-[#4B4870]">{previewText(replyTo)}</div>
          </div>
          <button className="icon-btn h-9 w-9" onClick={onCancelReply} aria-label="Cancel reply">
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
      {staged && <StagedFile staged={staged} onRemove={() => onStage(null)} />}
      {fileError && <p className="px-5 pt-2 text-xs text-[#B91C1C]" role="alert">{fileError}</p>}
      <div className="flex items-end gap-2 px-5 py-3">
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) onStage(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <button className="icon-btn h-11 w-11 shrink-0" onClick={() => fileInput.current?.click()} aria-label="Attach a file" title="Attach a photo, video or document">
          <Icon name="attach" />
        </button>
        <textarea
          onPaste={(e) => {
            const file = e.clipboardData?.files?.[0];
            if (file) {
              e.preventDefault();
              onStage(file);
            }
          }}
          ref={ref}
          rows={1}
          value={text}
          onChange={onChange}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
            if (e.key === "Escape") onCancelReply();
          }}
          maxLength={4000}
          placeholder={staged ? "Add a caption" : "Write a message"}
          aria-label="Message"
          className="scroll-thin min-h-11 flex-1 resize-none rounded-xl border border-line bg-[#F9F9FD] px-4 py-[11px] text-sm leading-5 outline-none focus:border-brand"
        />
        <button onClick={send} disabled={!text.trim() && !staged} aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:opacity-50">
          <Icon name="send" />
        </button>
      </div>
    </div>
  );
}

export default function Conversation({ conv, onBack, infoOpen, onToggleInfo }) {
  const { messages, meId, actions, typing, online } = useChat();
  const entry = messages[conv.id];
  const items = entry?.items;
  const [replyTo, setReplyTo] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [staged, setStaged] = useState(null);
  const [fileError, setFileError] = useState("");
  const [viewer, setViewer] = useState(null);
  const [dragging, setDragging] = useState(false);
  const scrollRef = useRef(null);

  function stage(file) {
    const checked = file ? checkFile(file) : null;
    setFileError(checked?.error || "");
    const next = file && !checked.error
      ? { file, kind: checked.kind, preview: checked.kind === "image" ? URL.createObjectURL(file) : null }
      : null;
    setStaged((prev) => {
      if (prev?.preview && prev.preview !== next?.preview) URL.revokeObjectURL(prev.preview);
      return next;
    });
  }
  const atBottom = useRef(true);
  const prevHeight = useRef(null);

  useEffect(() => {
    actions.setActive(conv.id);
    setReplyTo(null);
    setError("");
    setFileError("");
    setStaged((prev) => {
      if (prev?.preview) URL.revokeObjectURL(prev.preview);
      return null;
    });
    atBottom.current = true;
    if (!entry) actions.loadMessages(conv.id).catch((err) => setError(err.message));
    return () => actions.setActive(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv.id]);

  // Keep the view pinned to the bottom for new messages; keep position when older ones load.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (prevHeight.current != null) {
      el.scrollTop = el.scrollHeight - prevHeight.current;
      prevHeight.current = null;
    } else if (atBottom.current || items?.at(-1)?.senderId === meId) {
      el.scrollTop = el.scrollHeight;
    }
  }, [items, meId, typing[conv.id]]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mark as read while the chat is open and the tab is visible.
  const me = conv.members.find((m) => m.id === meId);
  const lastId = items?.filter((m) => !m.pending && !m.failed).at(-1)?.id || 0;
  useEffect(() => {
    const mark = () => {
      if (document.visibilityState === "visible" && lastId > (me?.lastReadId || 0)) actions.markRead(conv.id, lastId);
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [conv.id, lastId, me?.lastReadId, actions]);

  async function loadOlder() {
    setLoadingOlder(true);
    prevHeight.current = scrollRef.current?.scrollHeight ?? null;
    try {
      await actions.loadMessages(conv.id, true, items);
    } catch (err) {
      prevHeight.current = null;
      setError(err.message);
    }
    setLoadingOlder(false);
  }

  const title = convTitle(conv, meId);
  const other = conv.type === "direct" ? otherMember(conv, meId) : null;
  const typers = Object.keys(typing[conv.id] || {}).filter((id) => id !== meId);
  let subtitle;
  let subtitleLive = false;
  if (typers.length) {
    subtitleLive = true;
    subtitle = conv.type === "direct" ? "typing…" : `${typers.map((id) => conv.members.find((m) => m.id === id)?.name.split(" ")[0]).join(", ")} typing…`;
  } else if (other) {
    subtitleLive = !!online[other.id];
    subtitle = online[other.id] ? "online" : lastSeen(other.lastSeenAt);
  } else {
    subtitle = conv.members.map((m) => (m.id === meId ? "You" : m.name.split(" ")[0])).join(", ");
  }

  return (
    <main
      className="relative flex min-h-0 min-w-0 flex-1 flex-col"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files?.length) return;
        e.preventDefault();
        setDragging(false);
        stage(e.dataTransfer.files[0]);
      }}
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-3 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-brand bg-white/85 text-sm font-semibold text-brand">
          Drop to attach
        </div>
      )}
      {viewer && <Lightbox msg={viewer} onClose={() => setViewer(null)} />}
      <header className="flex h-[68px] shrink-0 items-center gap-2 border-b border-line bg-white px-3 sm:px-5">
        <button className="icon-btn md:hidden" onClick={onBack} aria-label="Back to chat list">
          <Icon name="back" />
        </button>
        <button onClick={onToggleInfo} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar name={title} color={convColor(conv, meId)} size={42} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{title}</span>
            <span className={`block truncate text-[13px] ${subtitleLive ? "text-[#15803D]" : "text-subtle"}`}>{subtitle}</span>
          </span>
        </button>
        <button className="icon-btn" onClick={onToggleInfo} aria-label={infoOpen ? "Hide details" : "Show details"} aria-pressed={infoOpen}>
          <Icon name="panel" />
        </button>
      </header>

      <div ref={scrollRef} onScroll={(e) => {
        const el = e.currentTarget;
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }} className="scroll-thin flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-5 sm:px-7">
        {!items ? (
          <div className="m-auto">{error ? <p className="text-sm text-[#B91C1C]">{error}</p> : <Spinner />}</div>
        ) : (
          <>
            {entry.hasMore ? (
              <button onClick={loadOlder} disabled={loadingOlder} className="mx-auto mb-2 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-medium text-muted hover:bg-surface">
                {loadingOlder ? "Loading…" : "Load earlier messages"}
              </button>
            ) : (
              <div className="mx-auto mb-3 flex items-center gap-1.5 rounded-lg bg-amber-soft px-3 py-1.5 text-xs text-muted">
                <Icon name="lock" size={13} /> Only members of this chat can see these messages.
              </div>
            )}
            {items.length === 0 && <p className="m-auto text-sm text-muted">No messages yet. Say hello!</p>}
            {items.map((m, i) => {
              const prev = items[i - 1];
              const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
              const showName = conv.type === "group" && (newDay || prev?.senderId !== m.senderId);
              return (
                <Fragment key={m.clientId || m.id}>
                  {newDay && (
                    <div className="mx-auto my-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted">{dayLabel(m.createdAt)}</div>
                  )}
                  <Bubble msg={m} mine={m.senderId === meId} conv={conv} meId={meId} showName={showName} onReply={setReplyTo} onOpenImage={setViewer} />
                </Fragment>
              );
            })}
            {typers.length > 0 && (
              <div className="flex gap-1 self-start rounded-[14px] rounded-tl-[4px] bg-white px-3.5 py-3" aria-label="typing">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-[7px] w-[7px] animate-bounce rounded-full bg-[#8A87AD]" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Composer conv={conv} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} staged={staged} onStage={stage} fileError={fileError} />
    </main>
  );
}
