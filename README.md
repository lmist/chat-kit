# chat-kit

A Vercel-hosted web chat built on the [Chat SDK](https://github.com/vercel/chat) (`npm i chat`).

This repo uses the published `chat` package and vendors the [shadcn chatbot kit](https://github.com/Blazity/shadcn-chatbot-kit) at `repos/shadcn-chatbot-kit`.

Agent instructions live in [AGENTS.md](./AGENTS.md).

## Production

- **URL:** https://chat-kit-sigma.vercel.app
- Chat UI at `/` talks to `/api/chat` through `@chat-adapter/web`.
- Without `XAI_API_KEY`, replies stream a deterministic `You said: …` echo.
- With `XAI_API_KEY` set on the Vercel project, replies stream from xAI (`grok-4.5`) using `toAiMessages` for history.
- Thread state uses `@chat-adapter/state-memory`. On Vercel that is per-isolate, so conversation history may reset on a cold start.

## Local

```bash
npm install
cp .env.example .env.local   # optional XAI_API_KEY
npm run dev
```

```bash
npm test
npm run build
```
