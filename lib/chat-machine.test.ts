import { createActor } from "xstate";
import { chatMachine } from "./chat-machine";
import { describe, expect, it } from "vitest";

function start() {
  const actor = createActor(chatMachine, { input: { threadId: "home" } });
  actor.start();
  return actor;
}

describe("chatMachine", () => {
  it("starts idle with the given threadId", () => {
    const actor = start();
    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().context.threadId).toBe("home");
  });

  it("idle → sending → streaming → idle", () => {
    const actor = start();
    actor.send({ type: "SUBMIT", text: "hi" });
    expect(actor.getSnapshot().value).toBe("sending");
    actor.send({ type: "TOKEN" });
    expect(actor.getSnapshot().value).toBe("streaming");
    expect(actor.getSnapshot().context.abortable).toBe(true);
    actor.send({ type: "DONE" });
    expect(actor.getSnapshot().value).toBe("idle");
    expect(actor.getSnapshot().context.abortable).toBe(false);
  });

  it("STOP from streaming goes to stopped; RETRY returns to sending", () => {
    const actor = start();
    actor.send({ type: "SUBMIT", text: "hi" });
    actor.send({ type: "TOKEN" });
    actor.send({ type: "STOP" });
    expect(actor.getSnapshot().value).toBe("stopped");
    actor.send({ type: "RETRY" });
    expect(actor.getSnapshot().value).toBe("sending");
  });

  it("FAIL records lastError; RETRY clears it", () => {
    const actor = start();
    actor.send({ type: "SUBMIT", text: "hi" });
    actor.send({ type: "FAIL", error: "boom" });
    expect(actor.getSnapshot().value).toBe("error");
    expect(actor.getSnapshot().context.lastError).toBe("boom");
    actor.send({ type: "RETRY" });
    expect(actor.getSnapshot().value).toBe("sending");
    expect(actor.getSnapshot().context.lastError).toBeNull();
  });

  it("NEW_THREAD resets context and returns to idle", () => {
    const actor = start();
    actor.send({ type: "SUBMIT", text: "hi" });
    actor.send({ type: "FAIL", error: "boom" });
    actor.send({ type: "NEW_THREAD", threadId: "next" });
    const snap = actor.getSnapshot();
    expect(snap.value).toBe("idle");
    expect(snap.context.threadId).toBe("next");
    expect(snap.context.lastError).toBeNull();
    expect(snap.context.lastUserText).toBeNull();
  });
});
