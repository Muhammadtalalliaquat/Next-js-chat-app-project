"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ChatProvider, useChat } from "@/lib/chat";
import { Logo } from "@/components/AuthShell";
import { Avatar, Icon, Spinner } from "@/components/ui";

const items = [
  { href: "/chats", icon: "chat", label: "Chats" },
  { href: "/status", icon: "status", label: "Status" },
  { href: "/calls", icon: "phone", label: "Calls" },
  { href: "/groups/new", icon: "group", label: "New group" },
];

function Rail() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { conversations } = useChat();
  const unread = Object.values(conversations).reduce((n, c) => n + (c.muted ? 0 : c.unreadCount), 0);

  const link = ({ href, icon, label }) => {
    const on = pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-label={label}
        title={label}
        aria-current={on ? "page" : undefined}
        className={`relative flex h-12 w-12 items-center justify-center rounded-xl transition ${on ? "bg-white/15 text-white" : "text-lilac hover:bg-white/10"}`}
      >
        <Icon name={icon} size={22} />
        {href === "/chats" && unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber px-1 text-[11px] font-semibold text-ink-rail">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="flex w-[72px] shrink-0 flex-col items-center gap-2 bg-ink-rail py-4">
      <div className="mb-4">
        <Logo />
      </div>
      {items.map(link)}
      <div className="flex-grow" />
      {link({ href: "/settings", icon: "settings", label: "Settings" })}
      <Link href="/settings" aria-label="My profile" className="mt-1 rounded-full ring-2 ring-transparent hover:ring-white/30">
        <Avatar name={user.name} color={user.avatarColor} size={40} />
      </Link>
    </nav>
  );
}

function ConnectionBanner() {
  const { status } = useChat();
  if (status === "online") return null;
  return (
    <div role="status" className="absolute left-1/2 top-3 z-50 -translate-x-1/2 rounded-full bg-ink-rail px-4 py-1.5 text-[13px] font-medium text-white shadow-lg">
      {status === "connecting" ? "Connecting…" : "Reconnecting… messages will send when you’re back online"}
    </div>
  );
}

export default function AppLayout({ children }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <ChatProvider>
      <div className="relative flex h-screen min-h-[560px] overflow-hidden bg-surface">
        <Rail />
        <ConnectionBanner />
        <div className="flex min-w-0 flex-1">{children}</div>
      </div>
    </ChatProvider>
  );
}
