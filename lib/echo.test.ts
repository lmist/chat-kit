import { describe, expect, it } from "vitest";
import { echoReply, echoStream } from "./echo";

describe("echoReply", () => {
  it("prefixes the user text", () => {
    expect(echoReply("ping")).toBe("You said: ping");
  });

  it("uses a placeholder for empty input", () => {
    expect(echoReply("   ")).toBe("You said: (empty message)");
  });
});

describe("echoStream", () => {
  it("yields the same assembled reply as echoReply", async () => {
    const chunks: string[] = [];
    for await (const chunk of echoStream("hello world")) {
      chunks.push(chunk);
    }
    expect(chunks.join("")).toBe(echoReply("hello world"));
    expect(chunks.length).toBeGreaterThan(1);
  });
});
