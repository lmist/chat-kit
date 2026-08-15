"use client";

import { useState } from "react";
import { useChat } from "@chat-adapter/web/react";
import { useMachine } from "@xstate/react";

import { chatMachine } from "@/lib/chat-machine";
import { textFromParts, toKitMessages } from "@/lib/kit-messages";
import { ChatComposer } from "@/components/chat-composer";
import { Button } from "@/components/ui/button";
import { ChatContainer, ChatMessages } from "@/components/ui/chat";
import { CopyButton } from "@/components/ui/copy-button";
import { MessageList } from "@/components/ui/message-list";
import { PromptSuggestions } from "@/components/ui/prompt-suggestions";

const SUGGESTIONS = [
  "What can you help me with?",
  "Summarize this in one sentence: Chat SDK talks to many chat platforms through one handler.",
  "Give me three concise tips for writing clearer prompts.",
];

function newThreadId(): string {
  return crypto.randomUUID();
}

export function ChatShell() {
  const [threadId, setThreadId] = useState(newThreadId);
  return (
    <ChatSession
      key={threadId}
      threadId={threadId}
      onNewThread={() => setThreadId(newThreadId())}
    />
  );
}

function ChatSession({
  threadId,
  onNewThread,
}: {
  threadId: string;
  onNewThread: () => void;
}) {
  const [snapshot, send] = useMachine(chatMachine, {
    input: { threadId },
  });

  const { messages, sendMessage, status, stop, regenerate } = useChat({
    api: "/api/chat",
    threadId,
    onData: () => send({ type: "TOKEN" }),
    onFinish: () => send({ type: "DONE" }),
    onError: (err) =>
      send({
        type: "FAIL",
        error: err instanceof Error ? err.message : String(err),
      }),
  });

  const isGenerating =
    snapshot.matches("sending") || snapshot.matches("streaming");
  const showTyping =
    snapshot.matches("sending") ||
    (snapshot.matches("streaming") && messages.at(-1)?.role === "user");
  const kitMessages = toKitMessages(messages);

  function submitText(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    send({ type: "SUBMIT", text: trimmed });
    void sendMessage({ text: trimmed });
    send({ type: "TOKEN" });
  }

  function handleStop() {
    send({ type: "STOP" });
    stop();
  }

  function handleRetry() {
    send({ type: "RETRY" });
    if (typeof regenerate === "function") {
      void regenerate();
      send({ type: "TOKEN" });
      return;
    }
    const last = snapshot.context.lastUserText;
    if (last) {
      void sendMessage({ text: last });
      send({ type: "TOKEN" });
    }
  }

  return (
    <ChatContainer className="h-full min-h-0">
      <header className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Assistant</h1>
          <p
            className="truncate text-xs text-muted-foreground"
            data-machine-state={String(snapshot.value)}
            data-hook-status={status}
          >
            {String(snapshot.value)}
            {status ? ` · ${status}` : ""}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onNewThread}>
          New conversation
        </Button>
      </header>

      {kitMessages.length === 0 ? (
        <PromptSuggestions
          label="Try these prompts"
          suggestions={SUGGESTIONS}
          onSelect={submitText}
        />
      ) : (
        <ChatMessages messages={kitMessages}>
          <MessageList
            messages={kitMessages}
            isTyping={showTyping}
            messageOptions={(message) => ({
              actions:
                message.role === "assistant" ? (
                  <CopyButton
                    content={textFromParts(message)}
                    copyMessage="Copied response to clipboard!"
                  />
                ) : undefined,
            })}
          />
        </ChatMessages>
      )}

      {snapshot.matches("error") || snapshot.matches("stopped") ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border bg-muted/50 px-3 py-2 text-sm">
          <p className="text-muted-foreground">
            {snapshot.matches("error")
              ? snapshot.context.lastError ?? "Something went wrong."
              : "Generation stopped."}
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      ) : null}

      <ChatComposer
        isGenerating={isGenerating}
        abortable={snapshot.context.abortable}
        onSubmitText={submitText}
        onStop={handleStop}
      />
    </ChatContainer>
  );
}
