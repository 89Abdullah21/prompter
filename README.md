<div align="center">

<img src="extension/icons/icon.svg" alt="" width="96" height="96" />

# AI Prompt Enhancer

**Turn a rough idea into a clear, structured prompt, right inside ChatGPT, Claude, Gemini and other AI chats.**

![Version 1.1.0](https://img.shields.io/badge/version-1.1.0-5b3fd6?style=flat-square)
![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)

[Quick start](#-quick-start) · [Usage](#-usage) · [Deploy](#-deploy) · [Development](#-development) · [Troubleshooting](#-troubleshooting)

<br />

<img src="docs/images/preview.png" alt="The preview panel showing a prompt rewritten into Role, Context and Task sections, with Replace, Copy and Dismiss buttons" width="460" />
<br /><br />
<sub>You type <b>“write a blog post about coffee”</b>. This is what comes back.</sub>

</div>

## ✨ Features

| Feature | What it does |
| --- | --- |
| ⚡ **One click or a shortcut** | Press **✨ Enhance** in the chat box, or `Alt+Shift+E` |
| 💬 **Works in 16 AI chats** | And you can [add any other site](#supported-sites) yourself |
| 🧱 **Structured output** | Role, Context, Task, Constraints and Output Format |
| 👀 **You stay in control** | Preview first, then replace, copy or dismiss. Undo for 8 seconds |
| 🎚️ **Two styles** | Detailed or concise |
| 🌍 **Keeps your language** | The prompt is rewritten in the language you typed |
| 🌗 **Light and dark mode** | Follows your system setting |
| 🔐 **Your key stays on the backend** | The Gemini API key never reaches the extension |

## 🧭 How it works

```mermaid
flowchart LR
    A["💬 Your AI chat"] -->|rough prompt| B["🧩 Extension"]
    B -->|prompt + shared secret| C["⚙️ Your backend"]
    C -->|prompt + API key| D["✨ Google Gemini"]
    D -->|enhanced prompt| C
    C --> B
    B -->|preview, then replace| A
```

| Folder | What's inside |
| --- | --- |
| [`extension/`](extension) | Manifest V3 extension: TypeScript, React, Vite |
| [`server/`](server) | Next.js backend, the only place the Gemini API key is stored |

## 🚀 Quick start

> [!TIP]
> New to this? [**Steps.md**](Steps.md) has the same setup in plain, click-by-click steps.

**You need**

- [Node.js](https://nodejs.org) 22.12 or newer
- Chrome 123 or newer, Brave or Microsoft Edge
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Start the backend

On Windows, double-click **`start-backend.bat`**. On any system, you can run:

```sh
npm install
npm run setup    # asks for your Gemini key, then prints your shared secret
npm start        # leave this running
```

<http://localhost:3000> should say **Running and ready**. Run `npm run setup` again whenever you need to see the secret.

### 2. Build and load the extension

```sh
npm run build:extension
```

Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select `extension/dist`.

In Brave or Edge, use `brave://extensions` or `edge://extensions`. Each browser needs its own setup.

### 3. Connect them

The Options page opens by itself. Paste the shared secret, click **Save and test**, then refresh any open AI chat tabs. The test sends one small prompt to Gemini.

<details>
<summary><b>See the Options page</b></summary>
<br />
<img src="docs/images/options.png" alt="The Options page with backend URL, shared secret, enhancement style, preview and enabled site settings" width="490" />
</details>

<details>
<summary><b>Backend settings</b> (<code>server/.env.local</code>)</summary>
<br />

| Variable | Value |
| --- | --- |
| `GEMINI_API_KEY` | Your key |
| `GEMINI_MODEL` | A Gemini Flash model ID ([current list](https://ai.google.dev/gemini-api/docs/models)) |
| `ENHANCER_SECRET` | A long random string. The placeholder `change-me` is refused |

</details>

## 💡 Usage

1. **Type** a rough prompt of at least 5 characters.
2. **Enhance** it with the ✨ button or `Alt+Shift+E` (`Option+Shift+E` on Mac).
3. **Choose** Replace, Copy or Dismiss (`Esc` also dismisses).
4. **Send** it as usual, or click **Undo** within 8 seconds.

To change the shortcut, open `chrome://extensions/shortcuts`. If another extension already uses the default, Chrome leaves it blank and you need to set it there. To reach Options later, click the toolbar icon.

### Supported sites

ChatGPT, Claude, Gemini, Microsoft Copilot, Perplexity, Grok, DeepSeek, Meta AI, Mistral, Qwen, Kimi, Z.ai, Poe, Duck.ai, HuggingChat and Google AI Studio.

**Any other site:** open Options, type its address under **Add another site** and allow access when the browser asks. The extension can only read sites on this list and ones you add. It works on most sites with a normal chat box.

## 🌐 Deploy

> [!WARNING]
> Anyone with the shared secret can use your Gemini quota, so share it only with people you trust. To revoke access, change `ENHANCER_SECRET` and redeploy.

### Backend on Vercel

1. Import the repository and set **Root Directory** to `server`.
2. Add `GEMINI_API_KEY`, `GEMINI_MODEL` and `ENHANCER_SECRET` as environment variables, then deploy.
3. Put the `https://` address in the extension's **Backend URL**. Use the production address; preview addresses are behind Vercel's login by default.

<details>
<summary><b>Backend on another Node.js host</b></summary>
<br />

| Setting | Value |
| --- | --- |
| Build command | `npm ci --include=dev && npm run build:server` |
| Start command | `npm run start:host --workspace server` |
| Health check | `/api/health` |

Run both commands from the repository root and set the three environment variables. The server listens on `PORT` (3000 if unset). The host must provide HTTPS.

</details>

<details>
<summary><b>Extension on the Chrome Web Store</b></summary>
<br />

`npm run package:extension` creates `release/ai-prompt-enhancer-<version>.zip` to upload in the [developer dashboard](https://chrome.google.com/webstore/devconsole). Raise `version` in `extension/manifest.json` for each update. The store also asks for screenshots and a privacy policy URL.

Every user needs a backend address and secret. That suits private or unlisted distribution; a public listing would need user accounts and per-user limits, which this project doesn't have.

</details>

## 💻 Development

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
- **Server:** code reloads by itself under `npm run dev:server`. If a change to `.env.local` isn't picked up, restart the server.

<details>
<summary><b>Test the backend with curl</b></summary>
<br />

With the server running (use Git Bash on Windows, and your own secret):

```sh
curl -i http://localhost:3000/api/enhance \
  -H "Content-Type: application/json" \
  -H "x-enhancer-secret: YOUR_SECRET" \
  -d '{"prompt":"write a blog post about coffee","style":"detailed","site":"chatgpt"}'
```

</details>

## 🩺 Troubleshooting

| What you see | What to do |
| --- | --- |
| "Backend not reachable" | Start it with `npm start`, and check the Backend URL in Options. |
| "Shared secret doesn't match" (401) | Make the secret in Options identical to the backend's `ENHANCER_SECRET`. Locally, `npm run setup` prints it. |
| "Gemini rejected the request" or "model not found" | Check `GEMINI_API_KEY` and `GEMINI_MODEL`. Google retires models from time to time. |
| "The extension was reloaded" | Refresh the chat tab. |

<details>
<summary><b>The Enhance button doesn't appear</b></summary>
<br />

Type at least 5 characters, refresh the tab, and check that the site is enabled in Options.

If it still doesn't show, the site has probably changed its markup. Right-click the chat input, choose **Inspect**, and add a matching selector to the top of `SELECTORS` in [`chatgpt.ts`](extension/src/content/adapters/chatgpt.ts) or [`claude.ts`](extension/src/content/adapters/claude.ts). All other sites share the detection in [`generic.ts`](extension/src/content/adapters/generic.ts). Then rebuild and reload.

</details>

<details>
<summary><b>The text reverts after Replace, or "Couldn't update the chat input"</b></summary>
<br />

The site's editor refused the change. Use **Copy** and paste it yourself. The code to adjust is `writeText` in [`dom.ts`](extension/src/content/adapters/dom.ts).

</details>

<details>
<summary><b>The backend ignores my system environment variables</b></summary>
<br />

When `server/.env.local` exists, it is the only source of settings. [`next.mjs`](server/scripts/next.mjs) ignores `GEMINI_API_KEY`, `GEMINI_MODEL` and `ENHANCER_SECRET` set in the operating system, which would otherwise win over the file. Without the file, as on a host, they are used.

`GOOGLE_GEMINI_BASE_URL` is always ignored, because it would send requests somewhere other than Google. Starting Next.js directly (`npx next dev`) skips all of this.

</details>

## 🔒 Privacy

The server stores nothing and logs only the time, status, text lengths and latency of each request.

> [!IMPORTANT]
> Your prompt is sent to Google's Gemini API, whose terms apply. Check them before sending anything confidential, particularly on the free tier.
