import { ChatShell } from "@/components/chat-shell";

export default function Page() {
  return (
    <main className="mx-auto flex h-dvh w-full max-w-3xl flex-col px-3 py-3 sm:px-4">
      <ChatShell />
    </main>
  );
}
