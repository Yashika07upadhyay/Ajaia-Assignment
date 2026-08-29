// Converts uploaded plain-text-ish files into a TipTap JSON document.
//
// Supported: .txt, .md (heading/bullet lines are recognized), .docx
// (text is extracted via mammoth; docx formatting such as bold/italic
// runs is NOT preserved — only structure-free paragraph text). This
// limitation is called out in the README and in the upload UI.

export const SUPPORTED_EXTENSIONS = ["txt", "md", "docx"] as const;

export function getExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

type TiptapNode = Record<string, unknown>;

function textNode(text: string): TiptapNode {
  return { type: "text", text };
}

function paragraph(text: string): TiptapNode {
  if (!text.trim()) return { type: "paragraph" };
  return { type: "paragraph", content: [textNode(text)] };
}

function heading(level: number, text: string): TiptapNode {
  return {
    type: "heading",
    attrs: { level: Math.min(Math.max(level, 1), 3) },
    content: text.trim() ? [textNode(text)] : [],
  };
}

function bulletList(items: string[]): TiptapNode {
  return {
    type: "bulletList",
    content: items.map((item) => ({
      type: "listItem",
      content: [paragraph(item)],
    })),
  };
}

/**
 * Turn raw text (plain .txt, or lightly-marked-up .md) into a TipTap
 * document. Pure function — easy to unit test independent of the
 * upload/HTTP plumbing.
 */
export function textToTiptapDoc(rawText: string): { type: string; content: TiptapNode[] } {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const content: TiptapNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = () => {
    if (bulletBuffer.length) {
      content.push(bulletList(bulletBuffer));
      bulletBuffer = [];
    }
  };

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);

    if (headingMatch) {
      flushBullets();
      content.push(heading(headingMatch[1].length, headingMatch[2]));
    } else if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1]);
    } else {
      flushBullets();
      if (line.trim().length > 0) {
        content.push(paragraph(line));
      }
    }
  }
  flushBullets();

  if (content.length === 0) {
    content.push({ type: "paragraph" });
  }

  return { type: "doc", content };
}

/**
 * Derive a reasonable document title from a filename, stripping the
 * extension and light slug-cleanup.
 */
export function titleFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt.replace(/[-_]+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : "Untitled import";
}

export interface ImportResult {
  title: string;
  content: { type: string; content: TiptapNode[] };
}

/**
 * Convert an uploaded file's raw bytes into a document. Dispatches by
 * extension. Throws for unsupported types so callers can return a
 * clean 400 to the client.
 */
export async function importFile(filename: string, buffer: Buffer): Promise<ImportResult> {
  const ext = getExtension(filename);
  const title = titleFromFilename(filename);

  if (ext === "txt" || ext === "md") {
    const text = buffer.toString("utf-8");
    return { title, content: textToTiptapDoc(text) };
  }

  if (ext === "docx") {
    // Lazy import: keeps mammoth (and its transitive deps) out of the
    // bundle path for requests that never touch docx.
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return { title, content: textToTiptapDoc(result.value) };
  }

  throw new Error(
    `Unsupported file type ".${ext || "unknown"}". Supported types: ${SUPPORTED_EXTENSIONS.join(", ")}.`
  );
}
