"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";

import { cn } from "@/lib/utils";
import { useAutosizeTextArea } from "@/components/hooks/use-autosize-textarea";
import { Button } from "@/components/ui/button";
import { InterruptPrompt } from "@/components/ui/interrupt-prompt";

type MessageInputProps = {
  value: string;
  onChange: React.ChangeEventHandler<HTMLTextAreaElement>;
  isGenerating: boolean;
  stop?: () => void;
  placeholder?: string;
  className?: string;
};

export function MessageInput({
  placeholder = "Ask AI...",
  className,
  value,
  onChange,
  stop,
  isGenerating,
}: MessageInputProps) {
  const [showInterruptPrompt, setShowInterruptPrompt] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useAutosizeTextArea({
    ref: textAreaRef,
    maxHeight: 240,
    borderWidth: 1,
    dependencies: [value],
  });

  if (!isGenerating && showInterruptPrompt) {
    setShowInterruptPrompt(false);
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (isGenerating && stop) {
        if (showInterruptPrompt) {
          stop();
          setShowInterruptPrompt(false);
          event.currentTarget.form?.requestSubmit();
        } else if (value) {
          setShowInterruptPrompt(true);
          return;
        }
      }

      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <div className="relative flex w-full">
      <InterruptPrompt
        isOpen={showInterruptPrompt}
        close={() => setShowInterruptPrompt(false)}
      />

      <div className="relative flex w-full items-center">
        <textarea
          aria-label="Write your prompt here"
          placeholder={placeholder}
          ref={textAreaRef}
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          className={cn(
            "z-10 w-full grow resize-none rounded-xl border border-input bg-background p-3 pr-14 text-sm ring-offset-background transition-[border] placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        />
      </div>

      <div className="absolute right-3 top-3 z-20 flex gap-2">
        {isGenerating && stop ? (
          <Button
            type="button"
            size="icon"
            className="h-8 w-8"
            aria-label="Stop generating"
            onClick={stop}
          >
            <Square className="h-3 w-3 animate-pulse" fill="currentColor" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            className="h-8 w-8 transition-opacity"
            aria-label="Send message"
            disabled={value === "" || isGenerating}
          >
            <ArrowUp className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}

MessageInput.displayName = "MessageInput";
