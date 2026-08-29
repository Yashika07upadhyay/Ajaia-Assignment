import "@/lib/db";
import { upsertUser, createDocument, upsertShare, listOwnedDocuments } from "@/lib/repo";

function main() {
  const asha = upsertUser({ name: "Asha Rao", email: "asha@ajaia.dev" });
  const ben = upsertUser({ name: "Ben Carter", email: "ben@ajaia.dev" });
  upsertUser({ name: "Chidi Okafor", email: "chidi@ajaia.dev" });

  const alreadySeeded = listOwnedDocuments(asha.id).length > 0;

  if (!alreadySeeded) {
    const content = JSON.stringify({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "text", text: "Welcome to Ajaia Docs" }],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "This document is owned by Asha and shared with Ben. Try editing it, then sign in as Ben to see the shared copy.",
            },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Bold, italic, underline formatting" }] },
              ],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Headings and lists" }] }],
            },
          ],
        },
      ],
    });

    const doc = createDocument({ title: "Welcome to Ajaia Docs", content, ownerId: asha.id });
    upsertShare({ documentId: doc.id, userId: ben.id, permission: "edit" });
  }

  console.log("Seeded users:");
  console.log("  - Asha Rao <asha@ajaia.dev>");
  console.log("  - Ben Carter <ben@ajaia.dev>");
  console.log("  - Chidi Okafor <chidi@ajaia.dev>");
}

main();
