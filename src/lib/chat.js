"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import { io } from "socket.io-client";
import { api, API_URL } from "./api";
import { useAuth } from "./auth";
import { checkFile, mediaSize, uploadToStorage } from "./files";

const ChatContext = createContext(null);

// ---------- helpers shared with components ----------

export const otherMember = (conv, meId) => conv.members.find((m) => m.id !== meId) || conv.members[0];
export const convTitle = (conv, meId) => (conv.type === "group" ? conv.name : otherMember(conv, meId)?.name || "Unknown");
export const convColor = (conv, meId) => (conv.type === "group" ? conv.avatarColor : otherMember(conv, meId)?.avatarColor);

// 'sending' | 'failed' | 'sent' | 'delivered' | 'seen'
export function messageStatus(msg, conv, meId) {
  if (msg.pending) return "sending";
  if (msg.failed) return "failed";
  const others = conv.members.filter((m) => m.id !== meId);
  if (!others.length) return "sent";
  if (others.every((m) => m.lastReadId >= msg.id)) return "seen";
  if (others.every((m) => m.lastDeliveredId >= msg.id)) return "delivered";
  return "sent";
}

export function sortConversations(list) {
  const t = (c) => c.lastMessage?.createdAt || c.createdAt;
  return [...list].sort((a, b) => (b.pinned - a.pinned) || (t(a) < t(b) ? 1 : -1));
}

// ---------- state ----------

const initial = { conversations: {}, loaded: false, messages: {}, online: {}, typing: {}, status: "connecting" };

const byId = (a, b) => (a.pending || a.failed ? 1 : 0) - (b.pending || b.failed ? 1 : 0) || a.id - b.id;

function putMessage(list, msg, clientId) {
  const out = list.filter((m) => m.id !== msg.id && !(clientId && m.clientId === clientId));
  out.push(msg);
  return out.sort(byId);
}

function patchConv(state, id, fn) {
  const conv = state.conversations[id];
  if (!conv) return state;
  return { ...state, conversations: { ...state.conversations, [id]: fn(conv) } };
}

function patchMessages(state, id, fn) {
  const entry = state.messages[id];
  if (!entry) return state;
  return { ...state, messages: { ...state.messages, [id]: { ...entry, items: fn(entry.items) } } };
}

function reducer(state, a) {
  switch (a.type) {
    case "status":
      return { ...state, status: a.status };
    case "conversations:set":
      return { ...state, loaded: true, conversations: Object.fromEntries(a.list.map((c) => [c.id, c])) };
    case "conversation:upsert":
      return { ...state, conversations: { ...state.conversations, [a.conv.id]: a.conv } };
    case "conversation:remove": {
      const conversations = { ...state.conversations };
      const messages = { ...state.messages };
      delete conversations[a.id];
      delete messages[a.id];
      return { ...state, conversations, messages };
    }
    case "messages:loaded": {
      const prev = state.messages[a.conversationId];
      const keep = a.older && prev ? prev.items : (prev?.items || []).filter((m) => m.pending || m.failed);
      let items = keep;
      for (const m of a.messages) items = putMessage(items, m);
      return {
        ...state,
        messages: { ...state.messages, [a.conversationId]: { items, hasMore: a.hasMore, loading: false } },
      };
    }
    case "message:pending":
      return patchMessages(state, a.message.conversationId, (items) => [...items, a.message]);
    case "message:failed":
      return patchMessages(state, a.conversationId, (items) =>
        items.map((m) => (m.clientId === a.clientId ? { ...m, pending: false, failed: a.error } : m)),
      );
    case "message:progress":
      return patchMessages(state, a.conversationId, (items) =>
        items.map((m) => (m.clientId === a.clientId ? { ...m, progress: a.progress } : m)),
      );
    case "message:discard":
      return patchMessages(state, a.conversationId, (items) => items.filter((m) => m.clientId !== a.clientId));
    case "message:new": {
      const { message, clientId, meId, activeId } = a;
      let next = patchMessages(state, message.conversationId, (items) => putMessage(items, message, clientId));
      next = patchConv(next, message.conversationId, (c) => {
        const newer = !c.lastMessage || message.id >= c.lastMessage.id;
        const unread = message.senderId !== meId && message.conversationId !== activeId && newer;
        return { ...c, lastMessage: newer ? message : c.lastMessage, unreadCount: c.unreadCount + (unread ? 1 : 0) };
      });
      return next;
    }
    case "message:updated": {
      const { message } = a;
      let next = patchMessages(state, message.conversationId, (items) =>
        items.some((m) => m.id === message.id) ? items.map((m) => (m.id === message.id ? message : m)) : items,
      );
      next = patchConv(next, message.conversationId, (c) => (c.lastMessage?.id === message.id ? { ...c, lastMessage: message } : c));
      return next;
    }
    case "receipt": {
      const { conversationId, userId, lastReadId, lastDeliveredId, meId } = a;
      return patchConv(state, conversationId, (c) => ({
        ...c,
        unreadCount: userId === meId && c.lastMessage && lastReadId >= c.lastMessage.id ? 0 : c.unreadCount,
        members: c.members.map((m) =>
          m.id === userId
            ? { ...m, lastReadId: Math.max(m.lastReadId, lastReadId), lastDeliveredId: Math.max(m.lastDeliveredId, lastDeliveredId) }
            : m,
        ),
      }));
    }
    case "read:local":
      return patchConv(state, a.conversationId, (c) => ({
        ...c,
        unreadCount: 0,
        members: c.members.map((m) => (m.id === a.meId ? { ...m, lastReadId: Math.max(m.lastReadId, a.messageId) } : m)),
      }));
    case "typing": {
      const conv = { ...(state.typing[a.conversationId] || {}) };
      if (a.isTyping) conv[a.userId] = true;
      else delete conv[a.userId];
      return { ...state, typing: { ...state.typing, [a.conversationId]: conv } };
    }
    case "presence:set":
      return { ...state, online: Object.fromEntries(a.ids.map((id) => [id, true])) };
    case "presence": {
      const online = { ...state.online };
      if (a.online) online[a.userId] = true;
      else delete online[a.userId];
      const conversations = a.lastSeenAt
        ? Object.fromEntries(
            Object.entries(state.conversations).map(([id, c]) => [
              id,
              { ...c, members: c.members.map((m) => (m.id === a.userId ? { ...m, lastSeenAt: a.lastSeenAt } : m)) },
            ]),
          )
        : state.conversations;
      return { ...state, online, conversations };
    }
    case "user:updated":
      return {
        ...state,
        conversations: Object.fromEntries(
          Object.entries(state.conversations).map(([id, c]) => [
            id,
            { ...c, members: c.members.map((m) => (m.id === a.user.id ? { ...m, ...a.user } : m)) },
          ]),
        ),
      };
    default:
      return state;
  }
}

// ---------- provider ----------

export function ChatProvider({ children }) {
  const { user, token, logout } = useAuth();
  const [state, dispatch] = useReducer(reducer, initial);
  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const typingTimers = useRef({});
  // Read through a ref so profile edits (which re-create logout) don't reconnect the socket.
  const logoutRef = useRef(logout);
  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);
  const meId = user?.id;

  const loadMessages = useCallback(async (conversationId, older = false, items = []) => {
    const before = older ? items.find((m) => !m.pending && !m.failed)?.id : undefined;
    const { messages } = await api(`/conversations/${conversationId}/messages?limit=50${before ? `&before=${before}` : ""}`);
    dispatch({ type: "messages:loaded", conversationId, messages, older, hasMore: messages.length === 50 });
  }, []);

  const resync = useCallback(async () => {
    const { conversations } = await api("/conversations");
    dispatch({ type: "conversations:set", list: conversations });
    const active = activeRef.current;
    if (active && conversations.some((c) => c.id === active)) await loadMessages(active);
  }, [loadMessages]);

  useEffect(() => {
    if (!token || !meId) return;
    const socket = io(API_URL, { auth: { token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;
    const timers = typingTimers.current;

    socket.on("connect", () => {
      dispatch({ type: "status", status: "online" });
      // Catch up on anything missed while disconnected.
      resync().catch(() => {});
      socket.emit("presence:get", null, (res) => res?.ok && dispatch({ type: "presence:set", ids: res.online }));
    });
    socket.on("disconnect", (reason) => {
      dispatch({ type: "status", status: "reconnecting" });
      // The server dropped us (e.g. password changed): try once; a revoked token ends in connect_error.
      if (reason === "io server disconnect") socket.connect();
    });
    socket.on("connect_error", (err) => {
      if (/session expired|not signed in/i.test(err.message)) logoutRef.current();
      else dispatch({ type: "status", status: "reconnecting" });
    });
    socket.on("message:new", ({ message, clientId }) => {
      dispatch({ type: "message:new", message, clientId, meId, activeId: activeRef.current });
      dispatch({ type: "typing", conversationId: message.conversationId, userId: message.senderId, isTyping: false });
    });
    socket.on("message:updated", ({ message }) => dispatch({ type: "message:updated", message }));
    socket.on("receipt", (r) => dispatch({ type: "receipt", ...r, meId }));
    socket.on("presence", (p) => dispatch({ type: "presence", ...p }));
    socket.on("user:updated", (u) => dispatch({ type: "user:updated", user: u }));
    socket.on("conversation:upsert", (conv) => dispatch({ type: "conversation:upsert", conv }));
    socket.on("conversation:removed", ({ conversationId }) => dispatch({ type: "conversation:remove", id: conversationId }));
    socket.on("typing", ({ conversationId, userId, isTyping }) => {
      const key = `${conversationId}:${userId}`;
      clearTimeout(timers[key]);
      dispatch({ type: "typing", conversationId, userId, isTyping });
      // Clear a stuck indicator if the "stopped typing" event never comes.
      if (isTyping) timers[key] = setTimeout(() => dispatch({ type: "typing", conversationId, userId, isTyping: false }), 6000);
    });

    return () => {
      Object.values(timers).forEach(clearTimeout);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, meId, resync]);

  const emit = useCallback(
    (event, data) =>
      new Promise((resolve) => {
        const s = socketRef.current;
        if (!s?.connected) return resolve({ ok: false, error: "You're offline. Reconnecting…" });
        s.timeout(10000).emit(event, data, (err, res) => resolve(err ? { ok: false, error: "The server didn't respond." } : res));
      }),
    [],
  );

  const setActive = useCallback((id) => {
    activeRef.current = id;
  }, []);

  // Sends text, or a file (with optional caption): the file is uploaded
  // to the server first (stored in MongoDB), then the message points at it.
  const send = useCallback(
    async (conversationId, body, replyTo, file) => {
      const clientId = crypto.randomUUID();
      const checked = file ? checkFile(file) : null;
      const dims = file && !checked.error ? await mediaSize(file, checked.kind) : {};
      const attachment = file
        ? { kind: checked.kind || "file", name: file.name, size: file.size, mime: checked.mime, ...dims, url: URL.createObjectURL(file), local: true }
        : null;
      dispatch({
        type: "message:pending",
        message: {
          id: Number.MAX_SAFE_INTEGER, clientId, conversationId, senderId: meId, body, pending: true, reactions: [],
          createdAt: new Date().toISOString(), attachment, file, progress: file ? 0 : undefined,
          replyTo: replyTo ? { id: replyTo.id, senderId: replyTo.senderId, body: replyTo.body, attachment: replyTo.attachment } : null,
        },
      });
      const fail = (error) => dispatch({ type: "message:failed", conversationId, clientId, error });

      let attachmentId = null;
      if (file) {
        if (checked.error) return fail(checked.error);
        try {
          const reserved = await api(`/conversations/${conversationId}/attachments`, {
            method: "POST",
            body: { name: file.name, mime: checked.mime, size: file.size, ...dims },
          });
          let shown = 0;
          await uploadToStorage(reserved.upload, file, (p) => {
            if (p - shown >= 0.02 || p === 1) {
              shown = p;
              dispatch({ type: "message:progress", conversationId, clientId, progress: p });
            }
          });
          attachmentId = reserved.attachmentId;
        } catch (err) {
          return fail(err.message);
        }
      }

      const res = await emit("message:send", { conversationId, body, attachmentId, replyToId: replyTo?.id ?? null, clientId });
      if (!res.ok) return fail(res.error);
      dispatch({ type: "message:new", message: res.message, clientId, meId, activeId: activeRef.current });
      if (attachment) setTimeout(() => URL.revokeObjectURL(attachment.url), 60_000);
    },
    [emit, meId],
  );

  const actions = useMemo(
    () => ({
      setActive,
      loadMessages,
      send,
      async retry(msg) {
        dispatch({ type: "message:discard", conversationId: msg.conversationId, clientId: msg.clientId });
        if (msg.attachment?.local) URL.revokeObjectURL(msg.attachment.url);
        await send(msg.conversationId, msg.body, msg.replyTo, msg.file);
      },
      discard(msg) {
        dispatch({ type: "message:discard", conversationId: msg.conversationId, clientId: msg.clientId });
        if (msg.attachment?.local) URL.revokeObjectURL(msg.attachment.url);
      },
      remove: (messageId) => emit("message:delete", { messageId }),
      react: (messageId, emoji) => emit("message:react", { messageId, emoji }),
      typing: (conversationId, isTyping) => socketRef.current?.connected && socketRef.current.emit("typing", { conversationId, isTyping }),
      markRead(conversationId, messageId) {
        dispatch({ type: "read:local", conversationId, messageId, meId });
        emit("conversation:read", { conversationId, messageId });
      },
      async openDirect(userId) {
        const { conversation } = await api("/conversations/direct", { method: "POST", body: { userId } });
        dispatch({ type: "conversation:upsert", conv: conversation });
        return conversation;
      },
      async createGroup(payload) {
        const { conversation } = await api("/conversations/group", { method: "POST", body: payload });
        dispatch({ type: "conversation:upsert", conv: conversation });
        return conversation;
      },
      async setPrefs(conversationId, prefs) {
        const { conversation } = await api(`/conversations/${conversationId}/me`, { method: "PATCH", body: prefs });
        dispatch({ type: "conversation:upsert", conv: conversation });
      },
      async addMembers(conversationId, userIds) {
        const { conversation } = await api(`/conversations/${conversationId}/members`, { method: "POST", body: { userIds } });
        dispatch({ type: "conversation:upsert", conv: conversation });
      },
      async leave(conversationId) {
        await api(`/conversations/${conversationId}/members/${meId}`, { method: "DELETE" });
        dispatch({ type: "conversation:remove", id: conversationId });
      },
    }),
    [emit, loadMessages, meId, send, setActive],
  );

  const value = useMemo(() => ({ ...state, meId, actions }), [state, meId, actions]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside ChatProvider");
  return ctx;
}
