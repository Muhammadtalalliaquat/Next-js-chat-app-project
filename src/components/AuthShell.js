import Link from "next/link";
import { Icon } from "./ui";

export function Logo({ size = 40 }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl bg-brand font-display font-bold text-white"
      style={{ width: size, height: size, fontSize: size / 2 }}
    >
      m
    </div>
  );
}

const points = [
  ["lock", "Private chats only the people in them can read"],
  ["check", "Read receipts, reactions and replies"],
  ["group", "Groups with admins and permissions"],
];

export default function AuthShell({ children }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-surface">
      <section className="flex min-w-0 flex-[1_1_480px] flex-col gap-8 bg-ink-rail px-8 py-10 text-white sm:px-14 sm:py-12">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="font-display text-[22px] font-bold">murmur</span>
        </div>
        <div className="flex max-w-[520px] flex-grow flex-col justify-center gap-5">
          <h1 className="font-display text-4xl font-bold leading-[1.05] sm:text-[52px]">Conversations that keep up with you.</h1>
          <p className="text-[17px] leading-relaxed text-lilac">
            One-to-one chats and groups with live typing, receipts and presence, synced to every browser you sign in to.
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {points.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-[15px] text-[#E0DEFA]">
                <Icon name={icon} className="text-[#FCD34D]" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-[#A5A2D9]">© {new Date().getFullYear()} Murmur</p>
      </section>
      <section className="flex min-w-0 flex-[1_1_520px] items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] rounded-[20px] border border-line bg-white p-7 shadow-[0_12px_32px_rgba(30,27,75,.08)] sm:p-9">
          {children}
        </div>
      </section>
    </div>
  );
}

export function AuthTabs({ active }) {
  const tab = (href, label, on) => (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`flex h-10 flex-1 items-center justify-center rounded-[9px] text-sm font-semibold ${on ? "bg-white text-ink shadow-sm" : "text-muted"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav className="mb-7 flex rounded-xl bg-surface p-1" aria-label="Account">
      {tab("/login", "Sign in", active === "login")}
      {tab("/register", "Create account", active === "register")}
    </nav>
  );
}
