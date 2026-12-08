import Link from "next/link";
import { Icon } from "./ui";

export default function ComingSoon({ icon, title, text }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-ink-night p-6 text-center text-white">
      <div className="flex h-[88px] w-[88px] items-center justify-center rounded-3xl bg-white/10 text-lilac">
        <Icon name={icon} size={40} strokeWidth={1.6} />
      </div>
      <h1 className="font-display text-[26px] font-semibold">{title}</h1>
      <p className="max-w-[380px] text-[15px] leading-relaxed text-lilac">{text}</p>
      <Link href="/chats" className="mt-2 inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-semibold text-ink-rail">
        Back to chats
      </Link>
    </main>
  );
}
