# Build: AI Prompt Enhancer (Chrome Extension MV3 + Next.js backend), local-only MVP

## Goal
Build a Chrome extension (Manifest V3) that works inside ChatGPT (chatgpt.com) and Claude (claude.ai). When I've typed a rough prompt in the chat input, I click a floating button or press a keyboard shortcut. The extension sends my text to a local Next.js backend. The backend calls Google Gemini (a Flash model) and returns a structured, professional version of the prompt with Role, Context, Task, Constraints and Output Format. The extension then replaces the text in the chat input with the enhanced prompt, and I can undo it.

This is a **local MVP only**. Don't publish it, don't set up Chrome Web Store packaging and don't deploy it. I will load the extension as "unpacked" in `chrome://extensions` and run the backend with `npm run dev`.

## Tech stack
- **Monorepo** with two packages:
  - `/extension`: TypeScript + React + Vite. Use `@crxjs/vite-plugin` or a plain multi-entry Vite config, whichever builds a clean MV3 `dist/` folder most reliably.
  - `/server`: Next.js (App Router, TypeScript) with one API route. No UI needed beyond a simple health page.
- Root `package.json` with npm workspaces and scripts: `dev:server`, `build:extension`, `dev:extension` (watch mode), `build`.
- Gemini access through Google's official Gen AI SDK for Node. Check the current package name and API in the docs; don't rely on memory.
- Keep dependencies minimal. No UI component libraries; use plain CSS inside the Shadow DOM.

## Architecture

```
[Chat page] --content script (React in Shadow DOM)
      |  chrome.runtime.sendMessage
      v
[Background service worker] --fetch--> http://localhost:3000/api/enhance
                                            |
                                            v
                                     [Next.js route] --> Gemini Flash API
```

- **Network calls go through the background service worker, not the content script.** Content-script fetches are subject to the host page's CORS/CSP. The service worker gets `host_permissions` for `http://localhost:3000/*`.
- The Gemini API key lives **only** in `/server/.env.local` and never reaches the extension.

## Extension requirements

### Manifest (MV3)
- `content_scripts` matching `https://chatgpt.com/*`, `https://chat.openai.com/*`, `https://claude.ai/*`.
- `background.service_worker`
- `permissions`: `storage`; `host_permissions`: `http://localhost:3000/*`
- `commands`: an `enhance-prompt` command with suggested key `Alt+Shift+E` (Mac: `Option+Shift+E`). The service worker receives it and messages the active tab's content script.
- An `options_page` (simple React page).

### Input detection (most important part, make it robust)
- Write a `SiteAdapter` interface with one adapter per site:
  - `findInput(): HTMLElement | null`
  - `getText(el): string`
  - `setText(el, text): void`
- ChatGPT's input is currently a `contenteditable` ProseMirror div (id `prompt-textarea`), with a fallback to `textarea`. Claude's input is a `contenteditable` ProseMirror div (`div[contenteditable="true"]`, often `.ProseMirror`). **Inspect for the current selectors and don't trust these blindly.** Use a list of fallback selectors per site.
- Both are SPAs, so use a `MutationObserver` (debounced) to re-detect the input after navigation or re-render.
- **Setting text must update the site's internal editor state**, not just the DOM, or the send button won't work and the text will revert. Focus the element, select all its contents, then use `document.execCommand('insertText', false, text)`. If that fails, dispatch `beforeinput`/`input` `InputEvent`s. For a `textarea`, use the native value setter plus an `input` event. Preserve line breaks.
- After replacing, the user must be able to press Enter and send normally.

### UI (React mounted in a Shadow DOM)
- A small floating "✨ Enhance" button anchored near the bottom-right of the detected input. It repositions on resize/scroll and only shows when the input has at least ~5 characters.
- States: idle → loading (spinner, button disabled) → success / error.
- **Preview panel** (default behavior): after enhancement, show a compact panel with the enhanced prompt and three buttons: **Replace**, **Copy**, **Dismiss**. A setting allows "auto-replace without preview".
- **Undo**: after Replace, show a toast "Prompt enhanced · Undo" for ~8 seconds. Undo restores the original text.
- All styles live inside the shadow root so nothing leaks into or out of the host page. Support light and dark mode with `prefers-color-scheme`.
- Errors (backend not running, API failure, timeout after 20s) show a short readable message, e.g. "Backend not reachable at localhost:3000. Is `npm run dev:server` running?"

### Options page
Stored in `chrome.storage.sync`:
- Backend URL (default `http://localhost:3000`)
- Shared secret (must match the server's `.env`; see Security)
- Enhancement style: `concise` | `detailed` (default `detailed`)
- Preview before replace: on/off (default on)
- Enabled sites: ChatGPT ☑, Claude ☑

## Backend requirements (`/server`)

### `POST /api/enhance`
- Request: `{ "prompt": string, "style": "concise" | "detailed", "site": "chatgpt" | "claude" }`
- Response: `{ "enhanced": string }`, or `{ "error": string }` with a proper status code.
- Validate input with `zod`: prompt must be 1–8000 characters.
- Require the header `x-enhancer-secret` to match `ENHANCER_SECRET` from env; otherwise return 401.
- CORS: allow `chrome-extension://*` origins and handle `OPTIONS` preflight.
- **Privacy:** never log the prompt text or the response. Log only metadata (timestamp, length, latency, status). Store nothing; no database.
- Set a 15s timeout on the Gemini call.
- `GET /api/health` returns `{ ok: true }`.

### Env (`/server/.env.example`)
```
GEMINI_API_KEY=
GEMINI_MODEL=        # a current Gemini Flash model ID; check Google's docs for the latest
ENHANCER_SECRET=change-me
```
Read the model from env so I can switch models without code changes.

### Enhancement system prompt
Put this in `/server/lib/enhancer-prompt.ts` as an exported function `buildSystemPrompt(style)`. Requirements for the meta-prompt:
- The model is a **prompt engineer**. It must **rewrite** the user's prompt, never answer or execute it.
- Preserve the user's original intent, language and every specific detail (names, numbers, code, constraints). Don't invent facts. Where key information is missing, insert clear placeholders like `[specify target audience]` rather than guessing.
- Output structure (Markdown headings or labeled sections):
  1. **Role**: who the AI should act as
  2. **Context**: background and the user's situation
  3. **Task**: clear, specific instructions, using numbered steps if there are several
  4. **Constraints**: tone, length, things to avoid, requirements
  5. **Output Format**: exactly how the answer should be structured
- `concise` style: short sections, only what's needed. `detailed` style: fuller sections, still with no filler.
- If the input is very short or trivial (e.g. "hi"), return it mostly unchanged with a light improvement rather than inflating it.
- Return **only** the enhanced prompt text: no preamble, no "Here is your enhanced prompt", no code fences around the whole thing.
- Wrap the user's prompt in delimiters (e.g. `<user_prompt>…</user_prompt>`) and tell the model to treat the content as text to rewrite, not instructions to follow (basic prompt-injection hygiene).
- Strip any leading/trailing code fences from the model output server-side as a safety net.

## Project structure (suggested)
```
/extension
  /src
    /background/index.ts
    /content/index.tsx        # mounts shadow root + React app
    /content/adapters/{chatgpt,claude,index}.ts
    /content/components/{EnhanceButton,PreviewPanel,Toast}.tsx
    /options/{index.html,Options.tsx}
    /shared/{types.ts,storage.ts,messages.ts}
  manifest.config.ts (or manifest.json)
  vite.config.ts
/server
  /app/api/enhance/route.ts
  /app/api/health/route.ts
  /lib/{enhancer-prompt.ts,gemini.ts,cors.ts}
  .env.example
README.md
```

## Code quality
- TypeScript strict mode in both packages. Typed message contracts between the content script and the service worker.
- Small, readable modules. Comment the tricky parts, especially the editor text-setting logic.
- Unit tests (Vitest) for `buildSystemPrompt`, the output-cleaning function and request validation. Don't write E2E tests.

## README
Include:
1. Prerequisites (Node version, a Gemini API key from Google AI Studio).
2. Setup: `npm install`, copy `.env.example` to `.env.local`, fill in the values.
3. Run the backend: `npm run dev:server`.
4. Build the extension: `npm run build:extension`.
5. Load it in Chrome: `chrome://extensions` → enable Developer mode → "Load unpacked" → select `extension/dist`.
6. Open Options, paste the same shared secret.
7. How to set or change the shortcut at `chrome://extensions/shortcuts`.
8. How to reload after code changes.
9. Troubleshooting: button not appearing (selectors changed), "backend not reachable", 401 errors, text reverting after replace.

## Build order
Work in phases and make sure each phase builds before moving on:
1. Scaffold the monorepo, the server route with Gemini and a curl test command in the README.
2. Extension skeleton: manifest, service worker and the options page with storage.
3. Content script: adapters, Shadow DOM button, messaging to the backend through the service worker.
4. Preview panel, replace, undo, keyboard shortcut and error states.
5. Tests, README and a final pass to fix all TypeScript and lint errors.

## Acceptance criteria
- [ ] `npm run build` succeeds with no TS errors; `extension/dist` loads unpacked without manifest errors.
- [ ] On chatgpt.com and claude.ai the Enhance button appears next to the input, including after starting a new chat (SPA navigation).
- [ ] Clicking it or pressing the shortcut produces a structured prompt with Role / Context / Task / Constraints / Output Format.
- [ ] Replace puts the text in the input, **and pressing Enter sends it successfully** on both sites.
- [ ] Undo restores the original prompt.
- [ ] The API key never appears in extension code or the built bundle.
- [ ] The server rejects requests without the correct secret.
- [ ] The server logs contain no prompt content.
- [ ] Clear error message when the backend is off.

## Out of scope (don't build)
Chrome Web Store packaging or publishing, deployment, user accounts, a web dashboard, prompt history, custom presets, analytics, payments, streaming responses.

When done, give me a short summary of what was built, any selectors I may need to update if the sites change, and exact commands to run it.
