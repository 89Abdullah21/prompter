import { SITES, type BuiltInSiteId } from "./sites";

export type EnhanceStyle = "concise" | "detailed";

export interface Settings {
  backendUrl: string;
  secret: string;
  style: EnhanceStyle;
  previewBeforeReplace: boolean;
  enabledSites: Record<BuiltInSiteId, boolean>;
}

export const DEFAULT_SETTINGS: Settings = {
  backendUrl: "http://localhost:3000",
  secret: "",
  style: "detailed",
  previewBeforeReplace: true,
  enabledSites: Object.fromEntries(SITES.map(({ id }) => [id, true])) as Record<BuiltInSiteId, boolean>,
};
