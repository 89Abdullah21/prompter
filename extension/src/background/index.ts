import { isEnhanceMessage, type EnhanceResult, type TriggerMessage } from "../shared/messages";
import { registerCustomSites } from "../shared/custom-sites";
import { loadSettings } from "../shared/storage";
import { callBackend } from "./enhance";

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse: (result: EnhanceResult) => void) => {
  if (!isEnhanceMessage(message)) return false;
  loadSettings()
    .then((settings) => callBackend(message, settings))
    .then(sendResponse, () => sendResponse({ ok: false, error: "Something went wrong in the extension." }));
  return true; // Keeps the channel open for the async reply.
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== "enhance-prompt" || tab?.id === undefined) return;
  const message: TriggerMessage = { type: "trigger-enhance" };
  // Rejects on tabs without our content script, where there is nothing to do.
  chrome.tabs.sendMessage(tab.id, message).catch(() => {});
});

chrome.permissions.onAdded.addListener(() => void registerCustomSites());
chrome.permissions.onRemoved.addListener(() => void registerCustomSites());

chrome.runtime.onInstalled.addListener(({ reason }) => {
  void registerCustomSites(); // The browser forgets registered scripts when the extension updates.
  // Nothing works until the shared secret is entered, so start there.
  if (reason === "install") void chrome.runtime.openOptionsPage();
});

chrome.action.onClicked.addListener(() => void chrome.runtime.openOptionsPage());
