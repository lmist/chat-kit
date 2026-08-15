import { streamText } from "ai";
import { xai } from "@ai-sdk/xai";
import { toAiMessages } from "chat/ai";
import type { Message } from "chat";
import { echoStream } from "./echo";

type ReplyThread = {
  recentMessages: Message[];
  post: (message: AsyncIterable<string> | string) => Promise<unknown>;
};

export function hasXaiApiKey(
  apiKey: string | undefined = process.env["XAI_API_KEY"],
): boolean {
  return Boolean(apiKey && apiKey.trim());
}

export async function postAssistantReply(
  thread: ReplyThread,
  userText: string,
  apiKey: string | undefined = process.env["XAI_API_KEY"],
): Promise<void> {
  if (!hasXaiApiKey(apiKey)) {
    await thread.post(echoStream(userText));
    return;
  }

  try {
    const history = await toAiMessages(thread.recentMessages);
    const result = streamText({
      model: xai("grok-4.5"),
      system: "You are a concise, helpful web assistant.",
      messages: history,
    });
    await thread.post(result.textStream);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await thread.post(`Sorry — the model failed: ${message}`);
  }
}
