import { z } from "zod";

export const MAX_PROMPT_LENGTH = 8000;

export const enhanceRequestSchema = z.object({
  prompt: z
    .string({ error: "prompt must be a string." })
    .max(MAX_PROMPT_LENGTH, { error: `Prompt is too long (maximum ${MAX_PROMPT_LENGTH} characters).` })
    .refine((value) => value.trim().length > 0, { error: "Prompt is empty." }),
  style: z.enum(["concise", "detailed"], { error: 'style must be "concise" or "detailed".' }),
  // Not a fixed list, so that a deployed backend keeps working when the extension adds a site.
  site: z.string({ error: "site must be a string." }).max(50, { error: "site is too long." }),
});

export type EnhanceRequest = z.infer<typeof enhanceRequestSchema>;
export type EnhanceStyle = EnhanceRequest["style"];
