import { assign, setup } from "xstate";

export type ChatMachineContext = {
  threadId: string;
  lastError: string | null;
  abortable: boolean;
  lastUserText: string | null;
};

export type ChatMachineEvent =
  | { type: "SUBMIT"; text: string }
  | { type: "TOKEN" }
  | { type: "DONE" }
  | { type: "FAIL"; error: string }
  | { type: "STOP" }
  | { type: "RETRY" }
  | { type: "NEW_THREAD"; threadId: string };

export const chatMachine = setup({
  types: {
    context: {} as ChatMachineContext,
    events: {} as ChatMachineEvent,
    input: {} as { threadId: string },
  },
  guards: {
    hasLastUserText: ({ context }) =>
      Boolean(context.lastUserText && context.lastUserText.trim()),
  },
}).createMachine({
  id: "chatSession",
  initial: "idle",
  context: ({ input }) => ({
    threadId: input.threadId,
    lastError: null,
    abortable: false,
    lastUserText: null,
  }),
  on: {
    NEW_THREAD: {
      target: ".idle",
      actions: assign(({ event }) => ({
        threadId: event.threadId,
        lastError: null,
        abortable: false,
        lastUserText: null,
      })),
    },
  },
  states: {
    idle: {
      on: {
        SUBMIT: {
          target: "sending",
          actions: assign(({ event }) => ({
            lastUserText: event.text,
            lastError: null,
            abortable: true,
          })),
        },
      },
    },
    sending: {
      on: {
        TOKEN: { target: "streaming" },
        DONE: {
          target: "idle",
          actions: assign({ abortable: false, lastError: null }),
        },
        FAIL: {
          target: "error",
          actions: assign(({ event }) => ({
            lastError: event.error,
            abortable: false,
          })),
        },
        STOP: {
          target: "stopped",
          actions: assign({ abortable: false }),
        },
      },
    },
    streaming: {
      on: {
        TOKEN: { target: "streaming" },
        DONE: {
          target: "idle",
          actions: assign({ abortable: false, lastError: null }),
        },
        FAIL: {
          target: "error",
          actions: assign(({ event }) => ({
            lastError: event.error,
            abortable: false,
          })),
        },
        STOP: {
          target: "stopped",
          actions: assign({ abortable: false }),
        },
      },
    },
    stopped: {
      on: {
        RETRY: {
          target: "sending",
          guard: "hasLastUserText",
          actions: assign({ abortable: true, lastError: null }),
        },
        SUBMIT: {
          target: "sending",
          actions: assign(({ event }) => ({
            lastUserText: event.text,
            lastError: null,
            abortable: true,
          })),
        },
      },
    },
    error: {
      on: {
        RETRY: {
          target: "sending",
          guard: "hasLastUserText",
          actions: assign({ abortable: true, lastError: null }),
        },
        SUBMIT: {
          target: "sending",
          actions: assign(({ event }) => ({
            lastUserText: event.text,
            lastError: null,
            abortable: true,
          })),
        },
      },
    },
  },
});
