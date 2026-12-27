import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "../manifest.json";
import { createGenericAdapter } from "../src/content/adapters/generic";
import { parseSite } from "../src/shared/custom-sites";
import { siteForHost, SITES } from "../src/shared/sites";

it("lists the same sites in the manifest and in sites.ts", () => {
  expect(manifest.content_scripts[0]?.matches).toEqual(SITES.flatMap((site) => site.matches));
});

it("recognises built-in hosts only by their exact name", () => {
  expect(siteForHost("gemini.google.com")).toBe("gemini");
  expect(siteForHost("huggingface.co")).toBe("huggingchat");
  expect(siteForHost("gemini.google.com.evil.example")).toBe("other");
});

describe("parseSite", () => {
  it.each(["chat.example.com", " https://chat.example.com/c/1?x=2 ", "https://chat.example.com:8443/"])(
    "accepts %s",
    (input) => expect(parseSite(input)).toEqual({ pattern: "https://chat.example.com/*" }),
  );
  it.each(["", "*", "*.example.com", "https://*/*", "http://chat.example.com", "localhost", "claude.ai", "a b"])(
    "rejects %j",
    (input) => expect(parseSite(input)).toHaveProperty("error"),
  );
});

describe("generic adapter", () => {
  afterEach(() => vi.restoreAllMocks());

  /** jsdom has no layout, so each element gives its own size as data-box="width,bottom". */
  function page(html: string) {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const [width = 0, bottom = 0] = (this.dataset.box ?? "").split(",").map(Number);
      return new DOMRect(0, bottom - 20, width, width ? 20 : 0);
    });
    document.body.innerHTML = html;
    return createGenericAdapter("other");
  }

  it("picks the lowest usable text box", () => {
    const adapter = page(`
      <textarea id="top" data-box="500,100"></textarea>
      <div id="chat" contenteditable="true" data-box="500,700"><p contenteditable="true" data-box="500,701">x</p></div>
      <textarea data-box="100,800"></textarea>
      <textarea readonly data-box="500,800"></textarea>
      <div aria-hidden="true"><textarea data-box="500,800"></textarea></div>`);
    expect(adapter.findInput()?.id).toBe("chat");
  });

  it("uses a one-line field only when it is wide and there is no larger text box", () => {
    const field = '<input data-box="200,50"><input id="ask" data-box="700,400">';
    expect(page(field).findInput()?.id).toBe("ask");
    expect(page(`${field}<textarea id="chat" data-box="500,300"></textarea>`).findInput()?.id).toBe("chat");
    expect(page('<input data-box="200,50">').findInput()).toBeNull();
  });

  it("keeps the box the user typed in after focus moves to our button", () => {
    const adapter = page(`
      <textarea id="edit" data-box="500,100"></textarea>
      <textarea id="chat" data-box="500,700"></textarea>
      <button></button>`);
    document.getElementById("edit")!.focus();
    expect(adapter.findInput()?.id).toBe("edit");
    document.querySelector("button")!.focus();
    expect(adapter.findInput()?.id).toBe("edit");
    document.getElementById("edit")!.remove();
    expect(adapter.findInput()?.id).toBe("chat");
  });
});
