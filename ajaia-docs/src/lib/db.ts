import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

// Storage: a single SQLite file on disk. Chosen over Postgres/Supabase
// for this scope — zero external services, trivial to run locally or
// in a single-container deployment. See ARCHITECTURE.md for the tradeoff.
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, "app.db");

// Dev-mode singleton so hot reload doesn't open a new handle each time.
const globalForDb = globalThis as unknown as { __ajaiaDb?: Database.Database };

export const db: Database.Database = globalForDb.__ajaiaDb ?? new Database(dbPath);
if (process.env.NODE_ENV !== "production") globalForDb.__ajaiaDb = db;

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    ownerId TEXT NOT NULL REFERENCES users(id),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS document_shares (
    id TEXT PRIMARY KEY,
    documentId TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id),
    permission TEXT NOT NULL DEFAULT 'edit',
    createdAt TEXT NOT NULL,
    UNIQUE(documentId, userId)
  );
`);
