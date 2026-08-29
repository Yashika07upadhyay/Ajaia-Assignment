export type AccessLevel = "owner" | "edit" | "view" | null;

export interface ShareRecord {
  userId: string;
  permission: string; // "edit" | "view"
}

export interface DocumentOwnership {
  ownerId: string;
}

/**
 * Resolve what level of access a user has to a document, given the
 * document's owner and its share records. Pure function — no DB, no
 * network — so it's cheap and reliable to unit test.
 */
export function getAccessLevel(
  doc: DocumentOwnership,
  shares: ShareRecord[],
  userId: string | null
): AccessLevel {
  if (!userId) return null;
  if (doc.ownerId === userId) return "owner";

  const share = shares.find((s) => s.userId === userId);
  if (!share) return null;

  // Default to the more restrictive level for any unrecognized
  // permission value, so a malformed/unexpected record never
  // accidentally grants edit access.
  return share.permission === "edit" ? "edit" : "view";
}

export function canEdit(level: AccessLevel): boolean {
  return level === "owner" || level === "edit";
}

export function canView(level: AccessLevel): boolean {
  return level !== null;
}
