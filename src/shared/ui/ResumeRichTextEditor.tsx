// Rich-text editor for resume entry descriptions. Unlike the site's
// RichTextEditor (which round-trips through Markdown), this stores HTML directly
// so text alignment and underline survive: Markdown can't represent them.
//
// This module carries the Quill dependency and loads through ResumeRichText's
// lazy door, so the editor's weight stays out of the first paint.

import { useState } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

interface ResumeRichTextEditorProps {
  /** The current body, as HTML rather than Markdown. */
  value: string;
  /** Called with the new HTML, already normalized when the editor is empty. */
  onChange: (html: string) => void;
  /** Shown while the editor holds nothing. */
  placeholder?: string;
}

const modules = {
  toolbar: [
    ["bold", "italic", "underline"],
    [{ list: "bullet" }, { list: "ordered" }],
    [{ align: "" }, { align: "center" }, { align: "right" }, { align: "justify" }],
    ["link"],
    ["clean"],
  ],
};

/**
 * The HTML a document keeps of the editor's content.
 *
 * Quill writes every space as an entity no line can break at, so each is read
 * as the space it was, while a non-breaking space somebody typed stands in the
 * HTML as itself and is kept. An editor nothing is left in reads as nothing.
 */
const toDescription = (html: string): string => (html === "<p></p>" ? "" : html.replaceAll("&nbsp;", " "));

/** The Quill-backed editor behind ResumeRichText's lazy door. */
const ResumeRichTextEditor = ({ value, onChange, placeholder }: ResumeRichTextEditorProps) => {
  // Quill's own HTML is the working state, and the document's copy takes its
  // place only when somebody else changed it. What this editor last handed over
  // tells the document's echo of it apart from a change from outside.
  const [html, setHtml] = useState(value);
  const [handedOver, setHandedOver] = useState<string | null>(null);
  const [seededFrom, setSeededFrom] = useState(value);
  if (value !== seededFrom) {
    setSeededFrom(value);
    if (value !== handedOver) setHtml(value);
  }

  const handleChange = (content: string, _change: unknown, source: string) => {
    setHtml(content);
    // Quill reports what it does by itself as well, and it lays a text out anew
    // as it opens it. A text nobody touched stays as it was written.
    if (source !== "user") return;
    const description = toDescription(content);
    setHandedOver(description);
    onChange(description);
  };

  return (
    <div className="resume-quill h-48 flex flex-col">
      <ReactQuill
        theme="snow"
        value={html}
        onChange={handleChange}
        modules={modules}
        className="h-full flex flex-col"
        placeholder={placeholder || "Description…"}
      />
    </div>
  );
};

export default ResumeRichTextEditor;
