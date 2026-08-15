# Build experience notes

## 1. What went well

- The Web adapter contract is real and small. `createWebAdapter` + `bot.webhooks.web(request, { waitUntil: after })` + `useChat` from `@chat-adapter/web/react` worked on the first correct POST. No need to invent an SSE route.
- Published docs in `node_modules/chat/docs/` plus https://chat-sdk.dev/adapters/official/web.md were enough to wire the singleton. `onDirectMessage` is the right handler for a web conversation; that routing note in `handling-events.mdx` / `direct-messages.mdx` is accurate.
- Streaming is the best part of the SDK. `thread.post(echoStream(...))` and `thread.post(result.textStream)` both produced AI SDK UI message-stream chunks (`text-start` / `text-delta` / `text-end`) that `useChat` understands.
- XState v5 `setup()` + `createActor` made the session machine easy to test without React. `lib/chat-machine.test.ts` drives the shipped machine through idle → sending → streaming → idle, STOP, FAIL, RETRY, and NEW_THREAD.
- Once the Vercel project `framework` was set to `nextjs`, `vercel --yes --prod` from the repo root built and aliased https://chat-kit-sigma.vercel.app. A production POST to `/api/chat` streamed `You said: ping`.

## 2. What the Chat SDK / skill / docs got wrong or left ambiguous

- `.agents/skills/chat-sdk/SKILL.md` is almost entirely Slack/Discord/templates. The Web adapter is one catalog bullet. The skill tells you to read `node_modules/chat/docs/` and `create-chat-sdk`, then stops. The page that actually matters is https://chat-sdk.dev/adapters/official/web.md.
- `create-chat-sdk` is the skill’s default path, but this repo already had a root `package.json` and AGENTS.md wants `app/` + `lib/` (not `src/`). Running the CLI would have fought the existing tree. AGENTS.md says “prefer create-chat-sdk flags,” which is the wrong default for an already-initialized repo.
- `Thread` is not a clean public export from `chat`’s main entry (`node_modules/chat/dist/index.d.ts` re-exports a minified `I` from `types-DBuoAcQU.d.ts`). I typed `postAssistantReply` against `{ recentMessages, post }` instead of `import type { Thread } from "chat"`.
- Web adapter `extractTextFromUIMessage` assumes `message.parts` exists (`node_modules/@chat-adapter/web/dist/index.js`). A `{ role, content }` body 500s or throws. The docs show `parts` in Vue/Svelte examples but the React snippet does not spell the POST envelope.
- Memory state is documented as “fine for a single-region demo.” On Vercel it is per-isolate. `persistMessageHistory: true` only helps a warm lambda. That is fine for echo; it is a trap if someone sets `XAI_API_KEY` and expects `toAiMessages(thread.recentMessages)` to survive cold starts.
- `chat` peers `ai@^6 || ^7`. npm resolved `ai@7` and `@ai-sdk/react@4`. That combo works, but nothing in the skill pins versions. A future major bump will silently change `useChat` options (`onFinish` vs `onEnd`).
- First `vercel --yes --prod` created project `chat-kit` with Framework Preset **Other** and Output Directory `public`. Next.js was already in `package.json`. The CLI still said “No framework detected” and the build failed with `No Output Directory named "public"`. I had to `PATCH /v9/projects/:id` with `framework=nextjs` and add `vercel.json`.

## 3. What the shadcn-chatbot-kit cost you

- The kit’s public API is the old AI SDK hook: `input`, `handleInputChange`, `handleSubmit`, `append`. That is still what `repos/shadcn-chatbot-kit/apps/www/content/docs/components/chat.mdx` documents (`import { useChat } from "ai/react"`). The demo in `registry/default/example/chat-demo.tsx` is a half-migration (`@ai-sdk/react` + `status`, but still `input` / `handleSubmit`). None of that maps onto `@chat-adapter/web/react`.
- I could not use the prebuilt `Chat` wrapper. It hardcodes `allowAttachments`, `transcribeAudio`, and the old submit signature. Copied `ChatContainer` / `ChatMessages` / `ChatForm` and rewrote the shell.
- `markdown-renderer.tsx` uses an **async Server Component** (`HighlightedPre`) plus dynamic `shiki` inside a client chat tree. That cannot ship as-is. I stripped highlighting and kept `react-markdown` + `remark-gfm`.
- `chat-message.tsx` uses Node `Buffer` for attachment previews. That is a browser-break. Dropped attachments/tools/reasoning.
- Extra kit deps I avoided by slimming: `framer-motion`, `remeda`, `shiki`, audio recording, Groq tools. The kit’s `www` `package.json` pulls Next 14 and `ai@4`; this app is Next 16 and `ai@7`. Copy-paste without adaptation would not typecheck.
- Prompt suggestions were a single `flex` row (`prompt-suggestions.tsx`). That overflows on mobile. Changed to `flex-col sm:flex-row`.
- `use-auto-scroll.ts` is the one kit hook I left with `useEffect`. It is scroll DOM sync, not session state.

## 4. What you would change about this repo’s AGENTS.md or the prompt

- Drop “prefer `create-chat-sdk`” when the repo already has a root app. Say: hand-write `lib/bot.ts` and `app/api/chat/route.ts` at the paths in the tree. Point at the Web adapter page first, Slack last.
- Publish the exact `useChat` POST body the adapter accepts (`id` + `messages[].parts[]`) in AGENTS.md. I had to read `node_modules/@chat-adapter/web/dist/index.js` (`handleWebhook`, `extractTextFromUIMessage`).
- Warn that the first `vercel --yes --prod` on a repo that started as “chat only” may not detect Next.js. Require `vercel.json` `{ "framework": "nextjs" }` in the file map.
- Say explicitly: do not copy `repos/shadcn-chatbot-kit/apps/www/app/api/chat/route.ts` (Groq + `toDataStreamResponse`). That route is the kit demo, not Chat SDK.
- `Thread` import / public types: tell agents to use structural types or `chat`’s documented `Thread` page, and that the published `.d.ts` is minified.
- Memory-on-Vercel caveat belongs in AGENTS.md next to “fine for a single-region demo,” not only in the agent’s head.
- BUILD-PROMPT’s “optional suggestions + new conversation” should stay optional. They were cheap and made the empty state look like a product.

## 5. Time sinks and dead ends

- **Vercel framework detection.** First production deploy built Next.js successfully, then failed because the project was preset “Other” / output `public`. Inspect: https://vercel.com/summerjam/chat-kit/54tdBzGcAwG7LV9LdzrusXjVyLbn. Fix: `vercel api /v9/projects/prj_AcXti2c4aZ87igskWlkg6lISblNS -X PATCH -F framework=nextjs --scope summerjam`, then redeploy. Also `vercel link` tried and failed to attach `lmist/chat-kit` on GitHub (`Failed to connect lmist/chat-kit to project`); upload-only deploy still worked.
- **TypeScript vs `ProcessEnv`.** Next/TS 7 typed `process.env` without `XAI_API_KEY`, and `{}` was not assignable to `ProcessEnv`. Switched `hasXaiApiKey` / `postAssistantReply` to take `string | undefined` and read `process.env["XAI_API_KEY"]`.
- **`markdown-renderer` `withClass`.** `keyof JSX.IntrinsicElements` includes SVG; React 19 typings rejected HTML `onCopy` on `SVGElement`. Used a string tag instead.
- **Kit API archaeology.** Reading `chat.tsx`, `chat-demo.tsx`, and `content/docs/components/chat.mdx` cost more time than writing a slim composer. The docs and the registry disagree with each other and with current `useChat`.
- **Playwright as a library.** `npx playwright --version` worked (1.62.1) but `import { chromium } from "playwright"` from scratch failed (`ERR_MODULE_NOT_FOUND`). `npx playwright screenshot` against `http://localhost:3017/` worked and captured `{SCRATCH}/ui.png`.
- **Deployment SSO.** The raw deployment URL `https://chat-kd99ri95c-summerjam.vercel.app` 302s to Vercel SSO. The aliased production domain `https://chat-kit-sigma.vercel.app` is public (HTTP 200). Easy to document the wrong URL if you copy the first “Production:” line from the CLI.
