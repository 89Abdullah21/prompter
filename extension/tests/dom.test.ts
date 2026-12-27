import { describe, expect, it } from "vitest";
import { readText, sameContent, writeText } from "../src/content/adapters/dom";

function editor(html: string): HTMLElement {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el;
}

describe("readText", () => {
  it.each([
    ["paragraphs", "<p>a</p><p>b</p>", "a\nb"],
    ["blank lines", '<p>a</p><p><br class="ProseMirror-trailingBreak"></p><p>b</p>', "a\n\nb"],
    ["hard breaks", "<p>a<br>b</p>", "a\nb"],
    ["inline marks", "<p>a <strong>b</strong> c</p>", "a b c"],
    ["lists", '<ul><li><p>a</p></li></ul><ol start="2"><li>b</li><li>c</li></ol>', "- a\n2. b\n3. c"],
    ["bare text", "a", "a"],
    ["an empty editor", "<p><br></p>", ""],
  ])("reads %s", (_name, html, expected) => {
    expect(readText(editor(html))).toBe(expected);
  });
});

describe("sameContent", () => {
  it("ignores Markdown markers and whitespace but not words", () => {
    expect(sameContent("## Role\n\n- Editor", "Role\nEditor")).toBe(true);
    expect(sameContent("Role: editor", "Role: author")).toBe(false);
  });
});

describe("writeText", () => {
  it("keeps words apart in a one-line field", async () => {
    const el = document.createElement("input");
    await writeText(el, "## Role\nWriter\n\n## Task");
    expect(el.value).toBe("## Role Writer ## Task");
  });

  it("sets a textarea and fires an input event", async () => {
    const el = document.createElement("textarea");
    let events = 0;
    el.addEventListener("input", () => events++);
    await writeText(el, "a\r\nb");
    expect(el.value).toBe("a\nb");
    expect(events).toBe(1);
  });
});
