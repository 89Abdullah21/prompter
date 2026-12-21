# Steps: how to run AI Prompt Enhancer

Follow these in order. Steps 1 to 5 are done once. Step 6 is what you repeat each day.

Dependencies are already installed and the extension is already built, so you can skip `npm install` and the build unless you change the code.

## 1. Get a Gemini API key

1. Open <https://aistudio.google.com/apikey> and sign in with a Google account.
2. Click **Create API key** and copy it.

## 2. Create the settings file

1. Open PowerShell.
2. Go to the project folder:

   ```
   cd C:\Users\Admin\Desktop\Extension
   ```

3. Create the settings file and open it:

   ```
   Copy-Item server/.env.example server/.env.local
   notepad server/.env.local
   ```

4. Fill in the three lines so they look like this, then save and close Notepad:

   ```
   GEMINI_API_KEY=paste-your-key-here
   GEMINI_MODEL=gemini-3.8-flash
   ENHANCER_SECRET=any-long-random-text-you-choose
   ```

   Remember the `ENHANCER_SECRET` value. You will paste it into the extension in step 5.

## 3. Start the backend

In the same PowerShell window:

```
npm run dev:server
```

Leave this window open. Open <http://localhost:3000> in your browser; all three variables should say **set**.

## 4. Load the extension in the browser

This PC has Google Chrome, Brave and Microsoft Edge. The same build works in all three. Each browser keeps its own copy and its own settings, so do step 4 and step 5 once in every browser you want to use.

**Chrome**

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select the folder `C:\Users\Admin\Desktop\Extension\extension\dist`.

**Brave**

1. Open `brave://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select the folder `C:\Users\Admin\Desktop\Extension\extension\dist`.

**Edge**

1. Open `edge://extensions`.
2. Turn on **Developer mode** (left side).
3. Click **Load unpacked**.
4. Select the folder `C:\Users\Admin\Desktop\Extension\extension\dist`.

## 5. Enter the shared secret

1. Click the **AI Prompt Enhancer** icon in the toolbar (it may be under the puzzle-piece menu). The Options page opens.
2. Paste the `ENHANCER_SECRET` value from step 2 into **Shared secret**.
3. Click **Save**.

## 6. Use it

1. Make sure the backend from step 3 is running.
2. Open <https://chatgpt.com> or <https://claude.ai>. If the tab was already open, refresh it.
3. Type a rough prompt (at least 5 characters) in the chat box.
4. Click **✨ Enhance** at the bottom-right of the chat box, or press `Alt+Shift+E`.
5. In the preview, click **Replace** (or **Copy** or **Dismiss**).
6. Press Enter to send. To go back to your original text, click **Undo** within 8 seconds.

## Each time after that

1. Open PowerShell and run:

   ```
   cd C:\Users\Admin\Desktop\Extension
   npm run dev:server
   ```

2. Use the extension as in step 6. The extension itself stays installed.

To stop the backend, press `Ctrl+C` in its window.

## If you change the code

1. Rebuild the extension:

   ```
   npm run build:extension
   ```

2. On the extensions page, click the reload icon on the extension's card.
3. Refresh the chat tab.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| No Enhance button | Type at least 5 characters and refresh the tab. Check the site is ticked in Options. |
| "Backend not reachable" | Start the backend (step 3). |
| "Shared secret doesn't match" | Make the secret in Options identical to `ENHANCER_SECRET` in `server/.env.local`. |
| "No shared secret set" | Do step 5. |
| "Gemini rejected the request" or "model not found" | Check `GEMINI_API_KEY` and `GEMINI_MODEL` in `server/.env.local`, then restart the backend. |
| The shortcut does nothing | Set it at `chrome://extensions/shortcuts`, `brave://extensions/shortcuts` or `edge://extensions/shortcuts`. |
| "Gemini API error (502)" | The backend was started before the fix that sends requests straight to Google. Stop it with `Ctrl+C` and run `npm run dev:server` again. |
| "The extension was reloaded" | Refresh the chat tab. |

`README.md` has more detail.
