# Ajaia Docs

A lightweight collaborative document editor, built for the Ajaia AI-Native
Full Stack Developer assignment. Create, edit, upload, and share rich-text
documents with a small team.

## What's included

- **Rich-text editing** — bold, italic, underline, headings (H1–H3), bulleted
  and numbered lists, undo/redo. Autosaves ~800ms after you stop typing.
- **File import** — upload `.txt`, `.md`, or `.docx` and it becomes a new
  editable document. `.docx` import extracts text only (no bold/italic/etc
  from the original file) — this limitation is shown in the upload UI.
- **Sharing** — a document owner can grant another seeded user "can edit" or
  "can view" access. The dashboard clearly separates "My documents" from
  "Shared with me."
- **Persistence** — everything is stored in a single SQLite file on disk, so
  documents and share settings survive a refresh or restart.
- **Mock auth** — no passwords. You "sign in" by picking one of three seeded
  accounts. This is an explicit, documented scope cut — see
  `ARCHITECTURE.md`.

## Tech stack

| Layer      | Choice                                   |
|------------|-------------------------------------------|
| Framework  | Next.js 14 (App Router, TypeScript)       |
| Editor     | TipTap (ProseMirror-based rich text)      |
| Database   | SQLite via `better-sqlite3`               |
| File import| `mammoth` (docx → text)                   |
| Tests      | Vitest                                    |

## Prerequisites

- Node.js 18.18+ (tested on Node 22)
- npm

## Local setup

```bash
# 1. Install dependencies
npm install

# 2. Seed the database with 3 demo users and one example document
npm run db:seed

# 3. Run the dev server
npm run dev
```

Open **http://localhost:3000** — you'll land on a sign-in screen listing the
seeded accounts.

### Seeded accounts

| Name         | Email             | Notes                                   |
|--------------|-------------------|------------------------------------------|
| Asha Rao     | asha@ajaia.dev    | Owns the example document, "Welcome to Ajaia Docs" |
| Ben Carter   | ben@ajaia.dev     | Has edit access to Asha's example doc   |
| Chidi Okafor | chidi@ajaia.dev   | No documents yet — good for testing "create" and "no access" flows |

To see the sharing flow: sign in as **Asha**, open "Welcome to Ajaia Docs,"
click **Share**, and grant **Chidi** access. Then sign out and sign back in
as **Chidi** — the document now appears under "Shared with me."

### Running tests

```bash
npm test
```

Covers the two pieces of pure business logic that are cheapest and most
valuable to unit test: access-level resolution (`src/lib/permissions.ts`,
9 tests) and the plain-text/markdown → TipTap-document conversion used by
file upload (`src/lib/fileImport.ts`, 9 tests).

### Production build

```bash
npm run build
npm start
```

## Deploying

This app needs a writable filesystem for its SQLite file, so it's best
suited to a host with persistent disk (e.g. a Render/Railway/Fly.io web
service, or a VM) rather than a purely serverless platform like Vercel's
default Next.js hosting, where the filesystem is ephemeral.

Minimal steps for a host like Render or Railway:
1. Push this repo to GitHub.
2. Create a new "Web Service" pointing at the repo.
3. Build command: `npm install && npm run build`
4. Start command: `npm run db:seed && npm start`
5. Set the `PORT` env var if your host requires it (Next.js reads it
   automatically); no other env vars are required.

## Known limitations / scope cuts

- **Auth is mocked.** No passwords, no signup — three seeded accounts you
  switch between. Chosen deliberately to keep the reviewer's setup to zero
  steps. Not representative of production auth.
- **`.docx` import is text-only.** Mammoth extracts raw text; original
  bold/italic/heading styling from the Word file is not preserved. The
  upload button and this README say so explicitly.
- **No real-time collaboration.** Two people editing the same document at
  the same time will overwrite each other on the next autosave (last write
  wins). Out of scope for this timebox — see `ARCHITECTURE.md` for what a
  next step would look like.
- **Sharing is single-level.** "Can edit" or "can view" — no granular
  permissions (comment-only, expiring links, link sharing, etc).
- **No version history.** Autosave overwrites the previous version.

## What I'd build next with another 2-4 hours

1. Real-time presence/collaboration (see `ARCHITECTURE.md` for the Yjs-based
   approach I'd take).
2. Basic version history (snapshot on each save, list + restore UI).
3. Export to PDF/Markdown.
4. Replace mock auth with a real email/password or magic-link flow.
5. Optimistic concurrency (a `version` column + conflict detection) so two
   editors don't silently clobber each other even without full real-time
   sync.
