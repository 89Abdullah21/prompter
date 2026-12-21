import { describe, expect, it } from "vitest";
import { cleanOutput } from "@/lib/clean-output";

describe("cleanOutput", () => {
  it.each([
    ["plain text", "  ## Role\nEditor\n ", "## Role\nEditor"],
    ["a bare wrapper", "```\n## Role\nEditor\n```", "## Role\nEditor"],
    ["a markdown wrapper", "```markdown\n## Role\n```", "## Role"],
    ["CRLF input", "```md\r\na\r\nb\r\n```", "a\nb"],
    ["a wrapper around a code block", "```markdown\nFix:\n```js\nx()\n```\n```", "Fix:\n```js\nx()\n```"],
    ["a dangling opening fence", "```markdown\n## Role", "## Role"],
    ["a dangling closing fence", "## Role\n```", "## Role"],
    ["echoed delimiters", "<user_prompt>\nhi\n</user_prompt>", "hi"],
    ["empty output", " \n ", ""],
  ])("cleans %s", (_name, input, expected) => {
    expect(cleanOutput(input)).toBe(expected);
  });

  it.each([
    ["a trailing code block", "Fix this:\n```js\nx()\n```"],
    ["a leading code block", "```js\nx()\n```\nFix this."],
    ["separate blocks at both ends", "```\na\n```\ntext\n```\nb\n```"],
    ["a single language block", "```js\nx()\n```"],
  ])("keeps %s", (_name, input) => {
    expect(cleanOutput(input)).toBe(input);
  });
});
