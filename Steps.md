# How to run and use AI Prompt Enhancer

Do part 1 once. After that, only part 2 is needed each day. Part 3 is optional.

## 1. Set up (once)

**Start the backend**

1. Install [Node.js](https://nodejs.org) 22.12 or newer, if you don't have it.
2. In the project folder, double-click **`start-backend.bat`**. The first time, it installs everything and asks for a Gemini API key (free from <https://aistudio.google.com/apikey>).
3. Wait until the window says **Ready**. Keep it open.
4. Open <http://localhost:3000>. It should say **Running and ready**.

**Get your shared secret**

Open PowerShell in the project folder and run `npm run setup`. It prints the secret; copy it.

**Add the extension to your browser**

1. If the folder `extension\dist` doesn't exist, run `npm run build:extension`.
2. Open `chrome://extensions` (Brave: `brave://extensions`, Edge: `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder `extension\dist`.
5. The Options page opens. Paste the secret into **Shared secret** and click **Save and test**.
6. When it says **It works**, refresh any open AI chat tabs.

Repeat this section in each browser you want to use.

## 2. Use it (every day)

1. Double-click **`start-backend.bat`** and wait for **Ready**. (Skip this if you deployed the backend in part 3.)
2. Open ChatGPT, Claude, Gemini or another supported AI chat and type a rough prompt.
3. Click **✨ Enhance** in the chat box, or press `Alt+Shift+E`.
4. Click **Replace**, then press Enter to send. **Undo** is offered for 8 seconds.

Close the backend window when you are done.

**Supported sites:** ChatGPT, Claude, Gemini, Microsoft Copilot, Perplexity, Grok, DeepSeek, Meta AI, Mistral, Qwen, Kimi, Z.ai, Poe, Duck.ai, HuggingChat and Google AI Studio.

**To use it on another site:**

1. Click the extension's icon to open Options.
2. Under **Add another site**, type the address, such as `chat.example.com`, and click **Add site**.
3. Click **Allow** when the browser asks, then refresh that site's tab.

## 3. Deploy it (optional)

After this the backend is always on, and you no longer need `start-backend.bat`.

1. Commit the project and push it to GitHub. `server/.env.local` is ignored by git, so your key is not uploaded.
2. Sign in to <https://vercel.com>, choose **Add New > Project** and import the repository.
3. Set **Root Directory** to `server`.
4. Under **Environment Variables**, add `GEMINI_API_KEY`, `GEMINI_MODEL` and `ENHANCER_SECRET`, with the values from `server/.env.local`.
5. Click **Deploy**, then open the address you get. It should say **Running and ready**.
6. In the extension's Options, set **Backend URL** to that address and click **Save and test**.

`README.md` covers other hosting services and the Chrome Web Store.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| No Enhance button | Type at least 5 characters and refresh the tab. Check the site is ticked or added in Options. |
| "Backend not reachable" | Start the backend, or check the Backend URL in Options. |
| "Shared secret doesn't match" | Run `npm run setup` and paste the secret it prints into Options. |
| "Gemini rejected the request" or "model not found" | Check `GEMINI_API_KEY` and `GEMINI_MODEL`, then restart or redeploy the backend. |
| "Port 3000 is in use" (`EADDRINUSE`) | The backend is already running in another window. Close that one first. |
| The shortcut does nothing | Set it at `chrome://extensions/shortcuts`. |
| "The extension was reloaded" | Refresh the chat tab. |
