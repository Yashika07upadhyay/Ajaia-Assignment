import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { createDocument, listOwnedDocuments, listSharedDocuments, getUserById } from "@/lib/repo";

const EMPTY_DOC = JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] });

export async function GET() {
  const userId = getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const owned = listOwnedDocuments(userId).map((d) => ({
    ...d,
    owner: getUserById(d.ownerId),
  }));

  const shared = listSharedDocuments(userId).map((d) => ({
    ...d,
    owner: getUserById(d.ownerId),
    myPermission: d.permission,
  }));

  return NextResponse.json({ owned, shared });
}

export async function POST(req: NextRequest) {
  const userId = getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const title =
    typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Untitled document";
  const content = typeof body.content === "string" ? body.content : EMPTY_DOC;

  const doc = createDocument({ title, content, ownerId: userId });
  return NextResponse.json({ document: doc }, { status: 201 });
}
