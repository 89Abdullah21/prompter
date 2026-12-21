import { createRoot } from "react-dom/client";
import { getAdapter } from "./adapters";
import { App } from "./App";
import styles from "./styles.css?inline";

function mount(): void {
  const adapter = getAdapter(location.hostname);
  if (!adapter) return;

  const host = document.createElement("div");
  host.id = "ai-prompt-enhancer";
  const shadow = host.attachShadow({ mode: "open" });
  // A constructed stylesheet, unlike a <style> element, is not subject to the page's CSP.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  shadow.adoptedStyleSheets = [sheet];
  const container = document.createElement("div");
  shadow.append(container);

  // Keep keys pressed in our UI away from the page: both sites have global shortcuts that
  // would otherwise move focus to the chat input.
  for (const type of ["keydown", "keypress", "keyup"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }

  // Attach outside <body>, which the site's framework owns and may re-render.
  document.documentElement.append(host);
  createRoot(container).render(<App adapter={adapter} />);
}

mount();
