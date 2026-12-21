import { z } from "zod";

export const MAX_PROMPT_LENGTH = 8000;

export const enhanceRequestSchema = z.object({
  prompt: z
    .string({ error: "prompt must be a string." })
    .max(MAX_PROMPT_LENGTH, { error: `Prompt is too long (maximum ${MAX_PROMPT_LENGTH} characters).` })
    .refine((value) => value.trim().length > 0, { error: "Prompt is empty." }),
  style: z.enum(["concise", "detailed"], { error: 'style must be "concise" or "detailed".' }),
  site: z.enum(["chatgpt", "claude"], { error: 'site must be "chatgpt" or "claude".' }),
});

export type EnhanceRequest = z.infer<typeof enhanceRequestSchema>;
export type EnhanceStyle = EnhanceRequest["style"];
