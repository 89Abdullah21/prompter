export type SiteId = "chatgpt" | "claude";
export type EnhanceStyle = "concise" | "detailed";

export interface Settings {
  backendUrl: string;
  secret: string;
  style: EnhanceStyle;
  previewBeforeReplace: boolean;
  enabledSites: Record<SiteId, boolean>;
}

export const DEFAULT_SETTINGS: Settings = {
  backendUrl: "http://localhost:3000",
  secret: "",
  style: "detailed",
  previewBeforeReplace: true,
  enabledSites: { chatgpt: true, claude: true },
};
