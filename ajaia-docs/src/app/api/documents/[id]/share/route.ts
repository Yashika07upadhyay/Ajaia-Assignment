import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getAccessLevel } from "@/lib/permissions";
import {
  getDocumentById,
  listSharesForDocument,
  upsertShare,
  deleteShare,
  getUserById,
} from "@/lib/repo";

function requireOwner(id: string, userId: string | null) {
  const doc = getDocumentById(id);
  if (!doc) return { doc: null, isOwner: false };
  const shares = listSharesForDocument(id);
  const level = getAccessLevel(doc, shares, userId);
  return { doc, isOwner: level === "owner" };
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, isOwner } = requireOwner(params.id, userId);
  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (!isOwner) return NextResponse.json({ error: "Only the owner can view sharing settings" }, { status: 403 });

  const shares = listSharesForDocument(params.id);
  return NextResponse.json({ shares });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, isOwner } = requireOwner(params.id, userId);
  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (!isOwner) return NextResponse.json({ error: "Only the owner can share this document" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const targetUserId = body.userId as string | undefined;
  const permission = body.permission === "view" ? "view" : "edit";

  if (!targetUserId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }
  if (targetUserId === doc.ownerId) {
    return NextResponse.json({ error: "Document owner already has full access" }, { status: 400 });
  }

  const targetUser = getUserById(targetUserId);
  if (!targetUser) {
    return NextResponse.json({ error: "That user does not exist" }, { status: 404 });
  }

  const share = upsertShare({ documentId: params.id, userId: targetUserId, permission });
  return NextResponse.json({ share: { ...share, user: targetUser } }, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = getSessionUserId();
  const { doc, isOwner } = requireOwner(params.id, userId);
  if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (!isOwner) return NextResponse.json({ error: "Only the owner can modify sharing" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const targetUserId = searchParams.get("userId");
  if (!targetUserId) {
    return NextResponse.json({ error: "userId query param is required" }, { status: 400 });
  }

  deleteShare(params.id, targetUserId);
  return NextResponse.json({ ok: true });
}
