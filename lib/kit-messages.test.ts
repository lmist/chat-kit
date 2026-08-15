import { describe, expect, it } from "vitest";
import { textFromParts, toKitMessages } from "./kit-messages";

describe("textFromParts", () => {
  it("joins text parts from the Web adapter message shape", () => {
    expect(
      textFromParts({
        parts: [
          { type: "text", text: "You said: " },
          { type: "text", text: "ping" },
          { type: "step-start" },
        ],
      }),
    ).toBe("You said: ping");
  });

  it("falls back to content when parts are missing", () => {
    expect(textFromParts({ content: "legacy" })).toBe("legacy");
  });
});

describe("toKitMessages", () => {
  it("maps adapter UI messages onto the kit Message shape", () => {
    const kit = toKitMessages([
      {
        id: "1",
        role: "user",
        parts: [{ type: "text", text: "hi" }],
      },
      {
        id: "2",
        role: "assistant",
        parts: [{ type: "text", text: "You said: hi" }],
      },
    ]);
    expect(kit).toEqual([
      {
        id: "1",
        role: "user",
        content: "hi",
        parts: [{ type: "text", text: "hi" }],
      },
      {
        id: "2",
        role: "assistant",
        content: "You said: hi",
        parts: [{ type: "text", text: "You said: hi" }],
      },
    ]);
  });
});
