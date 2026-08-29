import { v4 as uuid } from "uuid";
import { db } from "@/lib/db";

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Share {
  id: string;
  documentId: string;
  userId: string;
  permission: string;
  createdAt: string;
}

const now = () => new Date().toISOString();

// --- users -----------------------------------------------------------

export function listUsers(): User[] {
  return db.prepare("SELECT * FROM users ORDER BY name ASC").all() as User[];
}

export function getUserById(id: string): User | null {
  return (db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User) || null;
}

export function getUserByEmail(email: string): User | null {
  return (db.prepare("SELECT * FROM users WHERE email = ?").get(email) as User) || null;
}

export function upsertUser(input: { name: string; email: string }): User {
  const existing = getUserByEmail(input.email);
  if (existing) return existing;
  const user: User = { id: uuid(), name: input.name, email: input.email, createdAt: now() };
  db.prepare("INSERT INTO users (id, name, email, createdAt) VALUES (?, ?, ?, ?)").run(
    user.id,
    user.name,
    user.email,
    user.createdAt
  );
  return user;
}

// --- documents ---------------------------------------------------------

export function createDocument(input: { title: string; content: string; ownerId: string }): Document {
  const doc: Document = {
    id: uuid(),
    title: input.title,
    content: input.content,
    ownerId: input.ownerId,
    createdAt: now(),
    updatedAt: now(),
  };
  db.prepare(
    "INSERT INTO documents (id, title, content, ownerId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(doc.id, doc.title, doc.content, doc.ownerId, doc.createdAt, doc.updatedAt);
  return doc;
}

export function getDocumentById(id: string): Document | null {
  return (db.prepare("SELECT * FROM documents WHERE id = ?").get(id) as Document) || null;
}

export function listOwnedDocuments(ownerId: string): Document[] {
  return db
    .prepare("SELECT * FROM documents WHERE ownerId = ? ORDER BY updatedAt DESC")
    .all(ownerId) as Document[];
}

export function listSharedDocuments(userId: string): (Document & { permission: string })[] {
  return db
    .prepare(
      `SELECT d.*, s.permission as permission
       FROM document_shares s
       JOIN documents d ON d.id = s.documentId
       WHERE s.userId = ?
       ORDER BY d.updatedAt DESC`
    )
    .all(userId) as (Document & { permission: string })[];
}

export function updateDocument(
  id: string,
  patch: { title?: string; content?: string }
): Document | null {
  const existing = getDocumentById(id);
  if (!existing) return null;
  const title = patch.title ?? existing.title;
  const content = patch.content ?? existing.content;
  const updatedAt = now();
  db.prepare("UPDATE documents SET title = ?, content = ?, updatedAt = ? WHERE id = ?").run(
    title,
    content,
    updatedAt,
    id
  );
  return { ...existing, title, content, updatedAt };
}

export function deleteDocument(id: string): void {
  db.prepare("DELETE FROM documents WHERE id = ?").run(id);
}

// --- shares --------------------------------------------------------------

export function listSharesForDocument(documentId: string): (Share & { user: User })[] {
  const rows = db
    .prepare(
      `SELECT s.*, u.name as userName, u.email as userEmail
       FROM document_shares s
       JOIN users u ON u.id = s.userId
       WHERE s.documentId = ?`
    )
    .all(documentId) as (Share & { userName: string; userEmail: string })[];

  return rows.map((r) => ({
    id: r.id,
    documentId: r.documentId,
    userId: r.userId,
    permission: r.permission,
    createdAt: r.createdAt,
    user: { id: r.userId, name: r.userName, email: r.userEmail, createdAt: "" },
  }));
}

export function getShareForUser(documentId: string, userId: string): Share | null {
  return (
    (db
      .prepare("SELECT * FROM document_shares WHERE documentId = ? AND userId = ?")
      .get(documentId, userId) as Share) || null
  );
}

export function upsertShare(input: {
  documentId: string;
  userId: string;
  permission: string;
}): Share {
  const existing = getShareForUser(input.documentId, input.userId);
  if (existing) {
    db.prepare("UPDATE document_shares SET permission = ? WHERE id = ?").run(
      input.permission,
      existing.id
    );
    return { ...existing, permission: input.permission };
  }
  const share: Share = {
    id: uuid(),
    documentId: input.documentId,
    userId: input.userId,
    permission: input.permission,
    createdAt: now(),
  };
  db.prepare(
    "INSERT INTO document_shares (id, documentId, userId, permission, createdAt) VALUES (?, ?, ?, ?, ?)"
  ).run(share.id, share.documentId, share.userId, share.permission, share.createdAt);
  return share;
}

export function deleteShare(documentId: string, userId: string): void {
  db.prepare("DELETE FROM document_shares WHERE documentId = ? AND userId = ?").run(
    documentId,
    userId
  );
}
