# AI Prompt Enhancer

A Chrome extension that rewrites a rough prompt in ChatGPT or Claude into a structured one (Role, Context, Task, Constraints, Output Format). It talks to a small Next.js backend, on your machine or deployed to a host, which calls Google Gemini.

For short step-by-step instructions, see [Steps.md](Steps.md).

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

2. Create `server/.env.local`. This asks for your Gemini key, generates the shared secret and prints it. Run it again whenever you need to see the secret:

   ```
   npm run setup
   ```

   | Variable | Value |
   | --- | --- |
   | `GEMINI_API_KEY` | Your key |
   | `GEMINI_MODEL` | A Gemini Flash model ID ([current list](https://ai.google.dev/gemini-api/docs/models)) |
   | `ENHANCER_SECRET` | A long random string. The placeholder `change-me` is refused |

3. Start the backend and leave it running. On Windows you can double-click `start-backend.bat` instead, which also does steps 1 and 2:

   ```
   npm start
   ```

   <http://localhost:3000> shows whether each variable is set.

4. Build the extension:

   ```
   npm run build:extension
   ```

5. In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select `extension/dist`.

6. The Options page opens (later, click the toolbar icon to reach it). Paste the shared secret and click **Save and test**. This sends one small prompt to Gemini.

7. Refresh any ChatGPT or Claude tabs that were already open.

## Use

Type at least 5 characters in the chat input, then click **✨ Enhance** or press `Alt+Shift+E` (`Option+Shift+E` on Mac). Choose **Replace**, **Copy** or **Dismiss** (or press Esc). **Undo** is offered for 8 seconds after replacing.

To change the shortcut, open `chrome://extensions/shortcuts`. If another extension already uses the default, Chrome leaves it blank and you need to set it there.

## Deploy

### Backend on Vercel

Import the repository, set **Root Directory** to `server`, add the three environment variables above, and deploy. Then put the `https://` address in the extension's **Backend URL**. Use the production address; preview addresses are behind Vercel's login by default.

### Backend on another Node.js host

| Setting | Value |
| --- | --- |
| Build command | `npm ci --include=dev && npm run build:server` |
| Start command | `npm run start:host --workspace server` |
| Health check | `/api/health` |

Run both from the repository root and set the three environment variables. The server listens on `PORT` (3000 if unset). The host must provide HTTPS.

Anyone with the shared secret can use your Gemini quota, so share it only with people you trust. To revoke access, change `ENHANCER_SECRET` and redeploy.

### Extension on the Chrome Web Store

`npm run package:extension` creates `release/ai-prompt-enhancer-<version>.zip` to upload in the [developer dashboard](https://chrome.google.com/webstore/devconsole). Raise `version` in `extension/manifest.json` for each update. The store also asks for screenshots and a privacy policy URL.

Every user needs a backend address and secret. That suits private or unlisted distribution; a public listing would need user accounts and per-user limits, which this project doesn't have.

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
| `npm run dev:server` | Runs the backend and reloads it on code changes |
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

**"Backend not reachable".** Start it with `npm start`, and check the Backend URL in Options.

**"Shared secret doesn't match" (401).** The secret in Options must be identical to the backend's `ENHANCER_SECRET`. Locally, `npm run setup` prints it.

**Locally, settings come only from `server/.env.local`.** When that file exists, the server is started through `server/scripts/next.mjs`, which ignores `GEMINI_API_KEY`, `GEMINI_MODEL` and `ENHANCER_SECRET` set as operating-system environment variables; they would otherwise win over the file. Without the file, as on a host, they are used. `GOOGLE_GEMINI_BASE_URL` is always ignored, because it would send requests somewhere other than Google. Starting Next.js directly (`npx next dev`) skips this.

**"Gemini rejected the request" or "model not found".** Check `GEMINI_API_KEY` and `GEMINI_MODEL`. Google retires models from time to time.

**The text reverts after Replace, or "Couldn't update the chat input".** The site's editor refused the change. Use **Copy** and paste it yourself. The code to adjust is `writeText` in `extension/src/content/adapters/dom.ts`.

**"The extension was reloaded".** Refresh the chat tab.

## Privacy

The server stores nothing and logs only the time, status, text lengths and latency of each request. Your prompt is sent to Google's Gemini API, whose terms apply; check them before sending anything confidential, particularly on the free tier.
