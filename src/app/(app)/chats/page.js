"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useChat } from "@/lib/chat";
import ChatList from "@/components/chat/ChatList";
import Conversation from "@/components/chat/Conversation";
import InfoPanel from "@/components/chat/InfoPanel";
import { Icon } from "@/components/ui";

function ChatsView() {
  const params = useSearchParams();
  const router = useRouter();
  const { conversations, loaded } = useChat();
  const [infoOpen, setInfoOpen] = useState(false);
  const activeId = params.get("c");
  const conv = activeId ? conversations[activeId] : null;

  const select = useCallback((id) => router.push(id ? `/chats?c=${id}` : "/chats"), [router]);

  // The open chat was deleted or we left it.
  useEffect(() => {
    if (loaded && activeId && !conv) router.replace("/chats");
  }, [loaded, activeId, conv, router]);

  useEffect(() => {
    document.title = conv ? "Murmur" : "Chats · Murmur";
  }, [conv]);

  return (
    <div className="relative flex min-w-0 flex-1">
      <ChatList activeId={activeId} onSelect={select} className={conv ? "hidden md:flex" : "flex"} />
      {conv ? (
        <>
          <Conversation key={conv.id} conv={conv} onBack={() => select(null)} infoOpen={infoOpen} onToggleInfo={() => setInfoOpen((o) => !o)} />
          {infoOpen && <InfoPanel conv={conv} onClose={() => setInfoOpen(false)} onLeft={() => select(null)} />}
        </>
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center gap-3 p-6 text-center md:flex">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-brand shadow-sm">
            <Icon name="chat" size={36} strokeWidth={1.6} />
          </div>
          <h2 className="font-display text-2xl font-semibold">Pick a chat to start</h2>
          <p className="max-w-sm text-sm text-muted">Choose a conversation on the left, or start a new one with the pencil button.</p>
        </div>
      )}
    </div>
  );
}

export default function ChatsPage() {
  return (
    <Suspense>
      <ChatsView />
    </Suspense>
  );
}
