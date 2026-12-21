const FENCE = /^\s*(?:`{3,}|~{3,})\s*([\w+-]*)\s*$/;
const WRAPPER_LANGUAGES = new Set(["", "markdown", "md", "text", "txt", "plaintext"]);

/** The fence's language ("" for a bare fence), or null if the line is not a fence. */
function fenceLanguage(line: string | undefined): string | null {
  return FENCE.exec(line ?? "")?.[1]?.toLowerCase() ?? null;
}

/**
 * Safety net for models that ignore the "no wrapping" instruction. Removes echoed
 * delimiters and a code fence around the whole output, but leaves alone code blocks
 * that belong to the prompt (even when one is the first or last thing in it).
 */
export function cleanOutput(raw: string): string {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .trim()
    .replace(/^<user_prompt>\s*/i, "")
    .replace(/\s*<\/user_prompt>$/i, "")
    .trim();

  const lines = text.split("\n");
  const fences = lines.map(fenceLanguage).filter((language) => language !== null);
  const first = fenceLanguage(lines[0]);
  const last = lines.length > 1 ? fenceLanguage(lines.at(-1)) : null;
  const opensWrapper = first !== null && WRAPPER_LANGUAGES.has(first);

  // An odd number of fences means one is dangling: drop it from whichever end has it.
  if (fences.length % 2 === 1) {
    if (opensWrapper) return lines.slice(1).join("\n").trim();
    if (last === "") return lines.slice(0, -1).join("\n").trim();
    return text;
  }

  if (opensWrapper && last === "") {
    // If the next fence is bare it may close the first one, meaning these are two separate
    // blocks. An explicit "markdown" label settles it: that is a wrapper.
    const isWrapper = fences.length === 2 || fences[1] !== "" || first === "markdown" || first === "md";
    if (isWrapper) return lines.slice(1, -1).join("\n").trim();
  }
  return text;
}
