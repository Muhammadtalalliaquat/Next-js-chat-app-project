import ComingSoon from "@/components/ComingSoon";

export const metadata = { title: "Calls · Murmur" };

export default function CallsPage() {
  return <ComingSoon icon="phone" title="Voice and video calls are next" text="Calls need a WebRTC media layer on top of the chat server. They're planned for the next phase of the rebuild." />;
}
