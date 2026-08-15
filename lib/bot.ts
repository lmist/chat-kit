import { Chat } from "chat";
import { createWebAdapter } from "@chat-adapter/web";
import { createMemoryState } from "@chat-adapter/state-memory";
import { postAssistantReply } from "./reply";

const USER_NAME = "assistant";

export const bot = new Chat({
  userName: USER_NAME,
  adapters: {
    web: createWebAdapter({
      userName: USER_NAME,
      getUser: () => ({ id: "web-user", name: "You" }),
    }),
  },
  state: createMemoryState(),
  onLockConflict: "force",
  concurrency: "queue",
}).registerSingleton();

bot.onDirectMessage(async (thread, message) => {
  await postAssistantReply(thread, message.text ?? "");
});
