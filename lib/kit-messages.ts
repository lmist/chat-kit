export type UiChatMessage = {
  id: string;
  role: string;
  parts?: Array<{ type: string; text?: string }>;
  content?: string;
};

export type KitMessage = {
  id: string;
  role: "user" | "assistant" | (string & {});
  content: string;
  parts?: Array<{ type: "text"; text: string }>;
};

export function textFromParts(message: {
  parts?: Array<{ type: string; text?: string }>;
  content?: string;
}): string {
  if (message.parts?.length) {
    return message.parts
      .filter((part) => part.type === "text" && part.text)
      .map((part) => part.text as string)
      .join("");
  }
  return message.content ?? "";
}

export function toKitMessages(messages: UiChatMessage[]): KitMessage[] {
  return messages.map((message) => {
    const content = textFromParts(message);
    return {
      id: message.id,
      role: message.role,
      content,
      parts: content ? [{ type: "text" as const, text: content }] : [],
    };
  });
}
