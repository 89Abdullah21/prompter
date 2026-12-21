import { createRoot } from "react-dom/client";
import { loadSettings } from "../shared/storage";
import { Options } from "./Options";

void loadSettings().then((settings) => {
  createRoot(document.getElementById("root")!).render(<Options initial={settings} />);
});
