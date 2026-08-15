"use client";

import { useState, type FormEvent } from "react";

import { ChatForm } from "@/components/ui/chat";
import { MessageInput } from "@/components/ui/message-input";

type ChatComposerProps = {
  isGenerating: boolean;
  abortable: boolean;
  onSubmitText: (text: string) => void;
  onStop: () => void;
};

export function ChatComposer({
  isGenerating,
  abortable,
  onSubmitText,
  onStop,
}: ChatComposerProps) {
  const [input, setInput] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSubmitText(trimmed);
    setInput("");
  };

  return (
    <ChatForm
      className="mt-auto pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      isPending={isGenerating}
      handleSubmit={handleSubmit}
    >
      <MessageInput
        value={input}
        onChange={(event) => setInput(event.target.value)}
        isGenerating={isGenerating}
        stop={abortable ? onStop : undefined}
      />
    </ChatForm>
  );
}
