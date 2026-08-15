import { describe, expect, it } from "vitest";
import { echoReply } from "./echo";
import { hasXaiApiKey, postAssistantReply } from "./reply";

describe("hasXaiApiKey", () => {
  it("is false when the key is missing or blank", () => {
    expect(hasXaiApiKey(undefined)).toBe(false);
    expect(hasXaiApiKey("")).toBe(false);
    expect(hasXaiApiKey("   ")).toBe(false);
  });

  it("is true when a key is present", () => {
    expect(hasXaiApiKey("xai-test")).toBe(true);
  });
});

describe("postAssistantReply", () => {
  it("posts the shipped echo stream when XAI_API_KEY is unset", async () => {
    const posted: unknown[] = [];
    await postAssistantReply(
      {
        recentMessages: [],
        post: async (message) => {
          posted.push(message);
        },
      },
      "ping",
      undefined,
    );
    expect(posted).toHaveLength(1);
    const stream = posted[0] as AsyncIterable<string>;
    const chunks: string[] = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    expect(chunks.join("")).toBe(echoReply("ping"));
  });
});
