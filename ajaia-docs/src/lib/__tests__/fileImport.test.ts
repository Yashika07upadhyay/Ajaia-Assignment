import { describe, it, expect } from "vitest";
import { textToTiptapDoc, titleFromFilename, getExtension } from "@/lib/fileImport";

describe("getExtension", () => {
  it("extracts a lowercase extension", () => {
    expect(getExtension("Notes.TXT")).toBe("txt");
    expect(getExtension("report.final.docx")).toBe("docx");
  });

  it("returns an empty string when there is no extension", () => {
    expect(getExtension("README")).toBe("");
  });
});

describe("titleFromFilename", () => {
  it("strips the extension and cleans separators", () => {
    expect(titleFromFilename("project_notes-v2.md")).toBe("project notes v2");
  });

  it("falls back to a default title for an empty/odd filename", () => {
    expect(titleFromFilename(".md")).toBe("Untitled import");
  });
});

describe("textToTiptapDoc", () => {
  it("wraps plain text lines as paragraphs", () => {
    const doc = textToTiptapDoc("Hello world\nSecond line");
    expect(doc.type).toBe("doc");
    expect(doc.content).toHaveLength(2);
    expect(doc.content[0]).toMatchObject({ type: "paragraph" });
  });

  it("recognizes markdown-style headings", () => {
    const doc = textToTiptapDoc("# Title\n## Subtitle\nBody text");
    expect(doc.content[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
    expect(doc.content[1]).toMatchObject({ type: "heading", attrs: { level: 2 } });
    expect(doc.content[2]).toMatchObject({ type: "paragraph" });
  });

  it("groups consecutive bullet lines into a single bulletList node", () => {
    const doc = textToTiptapDoc("Intro\n- one\n- two\n- three\nOutro");
    expect(doc.content).toHaveLength(3); // paragraph, bulletList, paragraph
    const bulletList = doc.content[1] as any;
    expect(bulletList.type).toBe("bulletList");
    expect(bulletList.content).toHaveLength(3);
  });

  it("never produces an empty document — falls back to one empty paragraph", () => {
    const doc = textToTiptapDoc("");
    expect(doc.content).toHaveLength(1);
    expect(doc.content[0]).toMatchObject({ type: "paragraph" });
  });

  it("skips blank lines rather than creating empty paragraphs for each one", () => {
    const doc = textToTiptapDoc("First\n\n\nSecond");
    expect(doc.content).toHaveLength(2);
  });
});
