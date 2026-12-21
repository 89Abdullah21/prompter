# AI Prompt Enhancer

A Chrome extension that rewrites a rough prompt in ChatGPT or Claude into a structured one (Role, Context, Task, Constraints, Output Format). It talks to a small Next.js server on your machine, which calls Google Gemini. Local use only.

- `extension/`: Manifest V3 extension (TypeScript, React, Vite)
- `server/`: Next.js backend; the only place the Gemini API key is stored

## Prerequisites

- Node.js 22.12 or newer
- Chrome 123 or newer. Brave and Microsoft Edge also work; use `brave://extensions` or `edge://extensions` in place of `chrome://extensions`. Each browser needs its own **Load unpacked** and its own shared secret in Options.
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Setup

1. Install dependencies from the project root:

   ```
   npm install
   ```

2. Copy the env file.

   PowerShell:

   ```
   Copy-Item server/.env.example server/.env.local
   ```

   macOS/Linux:

   ```
   cp server/.env.example server/.env.local
   ```

3. Fill in `server/.env.local`:

   | Variable | Value |
   | --- | --- |
   | `GEMINI_API_KEY` | Your key |
   | `GEMINI_MODEL` | A Gemini Flash model ID, such as `gemini-3.8-flash` ([current list](https://ai.google.dev/gemini-api/docs/models)) |
   | `ENHANCER_SECRET` | Any long random string. This command makes one: `node -e "console.log(crypto.randomUUID())"` |

4. Start the backend and leave it running:

   ```
   npm run dev:server
   ```

   <http://localhost:3000> shows whether each variable is set.

5. Build the extension:

   ```
   npm run build:extension
   ```

6. In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select `extension/dist`.

7. Click the extension's toolbar icon to open **Options**. Paste the same value as `ENHANCER_SECRET` into **Shared secret** and save.

8. Refresh any ChatGPT or Claude tabs that were already open.

## Use

Type at least 5 characters in the chat input, then click **✨ Enhance** or press `Alt+Shift+E` (`Option+Shift+E` on Mac). Choose **Replace**, **Copy** or **Dismiss** (or press Esc). **Undo** is offered for 8 seconds after replacing.

To change the shortcut, open `chrome://extensions/shortcuts`. If another extension already uses the default, Chrome leaves it blank and you need to set it there.

## Test the backend with curl

With the server running (use Git Bash on Windows, and your own secret):

```
curl -i http://localhost:3000/api/enhance \
  -H "Content-Type: application/json" \
  -H "x-enhancer-secret: YOUR_SECRET" \
  -d '{"prompt":"write a blog post about coffee","style":"detailed","site":"chatgpt"}'
```

## Development

| Command | What it does |
| --- | --- |
| `npm run dev:extension` | Rebuilds the extension on every change |
| `npm run build` | Builds the server and the extension |
| `npm test` | Unit tests |
| `npm run typecheck` | Type checks both packages |
| `npm run lint` | ESLint |

After changing code:

- **Extension:** once it has rebuilt, click the reload icon on its card in `chrome://extensions`, then refresh the chat tab.
- **Server:** code reloads by itself. If a change to `.env.local` isn't picked up, restart the server.

## Troubleshooting

**The button doesn't appear.** Type at least 5 characters, refresh the tab, and check that the site is enabled in Options. If it still doesn't show, the site has probably changed its markup. Right-click the chat input, choose Inspect, and add a matching selector to the top of `SELECTORS` in `extension/src/content/adapters/chatgpt.ts` or `claude.ts`. Then rebuild and reload.

**"Backend not reachable".** Start it with `npm run dev:server`, and check that the Backend URL in Options has the right port.

**"Shared secret doesn't match" (401).** The secret in Options must be identical to `ENHANCER_SECRET` in `server/.env.local`.

**Settings come only from `server/.env.local`.** The server is started through `server/scripts/next.mjs`, which ignores `GEMINI_API_KEY`, `GEMINI_MODEL`, `ENHANCER_SECRET` and `GOOGLE_GEMINI_BASE_URL` when they are set as operating-system environment variables. Without that, those would win over `.env.local`, and `GOOGLE_GEMINI_BASE_URL` would send requests somewhere other than Google. Starting Next.js directly (`npx next dev`) skips this.

**"Gemini rejected the request" or "model not found".** Check `GEMINI_API_KEY` and `GEMINI_MODEL`. Google retires models from time to time.

**The text reverts after Replace, or "Couldn't update the chat input".** The site's editor refused the change. Use **Copy** and paste it yourself. The code to adjust is `writeText` in `extension/src/content/adapters/dom.ts`.

**"The extension was reloaded".** Refresh the chat tab.

## Privacy

The server stores nothing and logs only the time, status, text lengths and latency of each request. Your prompt is sent to Google's Gemini API, whose terms apply; check them before sending anything confidential, particularly on the free tier.
