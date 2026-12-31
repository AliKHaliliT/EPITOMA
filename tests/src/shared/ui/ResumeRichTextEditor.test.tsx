// @vitest-environment jsdom
// Pins what the description editor hands to the document: the words a person
// changed, with ordinary spaces between them, and nothing at all while nobody
// has touched the text. The library behind the editor reports what it does by
// itself as well, and writes every space as one no line can break at.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Quill } from "react-quill-new";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ResumeRichTextEditor from "@/shared/ui/ResumeRichTextEditor";

const STORED = "<ul>\n<li>Kept the <strong>harbor light</strong> burning.</li>\n</ul>";
const NO_BREAK = "\u00a0";

let page: HTMLElement;
let root: Root;
let told: string[];

const show = (value: string) =>
  act(async () => {
    root.render(<ResumeRichTextEditor value={value} onChange={(html) => told.push(html)} />);
  });
// The editor as its library knows it, which is how a keystroke reaches it.
const editor = () => Quill.find(page.querySelector(".ql-container")!) as Quill;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  page = document.body.appendChild(document.createElement("div"));
  root = createRoot(page);
  told = [];
});

afterEach(async () => {
  await act(async () => root.unmount());
  page.remove();
});

describe("ResumeRichTextEditor", () => {
  it("says nothing while nobody has touched the text it opened", async () => {
    await show(STORED);
    expect(editor().getText()).toContain("Kept the harbor light burning.");
    expect(told).toEqual([]);
  });

  it("hands over typed words with spaces a line can break at", async () => {
    await show("<p>Kept the light.</p>");
    await act(async () => void editor().insertText(0, "I have ", "user"));
    expect(told).toEqual(["<p>I have Kept the light.</p>"]);
  });

  it("keeps a non-breaking space somebody typed", async () => {
    await show("<p>photos</p>");
    await act(async () => void editor().insertText(0, `16${NO_BREAK}MP `, "user"));
    expect(told).toEqual([`<p>16${NO_BREAK}MP photos</p>`]);
  });

  it("keeps the words and the place in them while the document answers each keystroke", async () => {
    await show("<p>Kept</p>");
    for (const letter of [" ", "i", "t"]) {
      await act(async () => void editor().insertText(editor().getLength() - 1, letter, "user"));
      await show(told.at(-1)!);
    }
    expect(told.at(-1)).toBe("<p>Kept it</p>");
    expect(editor().getText()).toBe("Kept it\n");
  });

  it("hands over an emptied text as nothing", async () => {
    await show("<p>Kept the light.</p>");
    await act(async () => void editor().deleteText(0, editor().getLength(), "user"));
    expect(told.at(-1)).toBe("");
  });

  it("shows a text that was replaced from outside, as a sync does", async () => {
    await show("<p>Kept the light.</p>");
    await show("<p>Built the lantern.</p>");
    expect(editor().getText()).toBe("Built the lantern.\n");
    expect(told).toEqual([]);
  });
});
