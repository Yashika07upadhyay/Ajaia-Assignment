import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getAccessLevel, canEdit } from "@/lib/permissions";
import { getDocumentById, listSharesForDocument, updateDocument, deleteDocument, getUserById } from "@/lib/repo";

function loadDocWithAccess(id: string, userId: string | null) {
  const doc = getDocumentById(id);
  if (!doc) return { doc: null, level: null, shares: [] };

  const shares = listSharesForDocument(id);
  const level = getAccessLevel(doc, shares, userId);
  return { doc, level, shares };
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, level, shares } = loadDocWithAccess(params.id, userId);

  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (!level) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  const owner = getUserById(doc.ownerId);
  return NextResponse.json({
    document: { ...doc, owner, shares },
    accessLevel: level,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, level } = loadDocWithAccess(params.id, userId);

  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (!canEdit(level)) {
    return NextResponse.json({ error: "You do not have edit access to this document" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const patch: { title?: string; content?: string } = {};

  if (typeof body.title === "string") {
    const trimmed = body.title.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
    }
    if (trimmed.length > 200) {
      return NextResponse.json({ error: "Title is too long (max 200 characters)" }, { status: 400 });
    }
    patch.title = trimmed;
  }

  if (typeof body.content === "string") {
    try {
      JSON.parse(body.content);
    } catch {
      return NextResponse.json({ error: "content must be valid JSON" }, { status: 400 });
    }
    patch.content = body.content;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const updated = updateDocument(doc.id, patch);
  return NextResponse.json({ document: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, level } = loadDocWithAccess(params.id, userId);

  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (level !== "owner") {
    return NextResponse.json({ error: "Only the owner can delete this document" }, { status: 403 });
  }

  deleteDocument(doc.id);
  return NextResponse.json({ ok: true });
}
