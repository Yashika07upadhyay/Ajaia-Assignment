# Architecture Note

## Framing

The brief is intentionally broad (creation/editing, upload, sharing,
persistence) with a 4–6 hour timebox. I treated "depth in a few important
areas" as the real instruction, and picked depth on: (1) the core edit loop
feeling solid and not janky, and (2) access control being genuinely correct
rather than just visually plausible. Everything else was scoped down hard.

## Stack choices and why

**Next.js App Router, single repo, single deploy.** A document editor's
frontend and backend are tightly coupled (autosave, access checks on every
read/write). Colocating them in one Next.js app removes an entire category
of "which origin, which CORS config, which env var" busywork that doesn't
demonstrate anything about product judgment — it just eats time.

**SQLite via `better-sqlite3`, not Postgres/Supabase.** I started with
Prisma + SQLite, but Prisma's `postinstall` step needs to download a native
query-engine binary from `binaries.prisma.sh`. That's a single point of
failure I don't want a reviewer to hit on an unfamiliar network — it's
exactly the kind of "works on my machine" risk this assignment is implicitly
testing for. `better-sqlite3` is a synchronous, dependency-light native
module that compiles via standard npm/node-gyp, with no extra network calls
at install time, and it's fast enough that the whole data layer is
synchronous, plain functions — no async ceremony for what are ultimately a
handful of single-table queries. The cost: SQLite doesn't horizontally
scale and needs a host with a persistent disk (documented in the README).
For a demo/internal tool at this scope, that's the right trade.

**TipTap over building a rich-text editor from scratch or using a heavier
suite (e.g. a full Google-Docs-style canvas editor).** TipTap is
ProseMirror under a React-friendly API. It gets bold/italic/underline/
headings/lists working correctly (including correct undo/redo and paste
handling) without me hand-rolling contenteditable edge cases, which is
exactly the kind of infrastructure work that isn't the point of this
exercise. Content is stored as TipTap's JSON document format — structured,
diffable, and reasonably future-proof if I wanted to add commenting or
version history later (both operate more cleanly on structured content than
on raw HTML).

**Mock, cookie-based auth instead of a real auth provider.** The brief
explicitly allows this ("You may simulate users with seeded accounts,
mocked auth"). A real auth flow (password hashing, email verification, OAuth)
is a solved, well-known problem that wouldn't tell you anything new about my
judgment, and it adds real friction for a reviewer who just wants to test
sharing behavior with two accounts. The cookie holds a plain user id — no
JWT, no expiry logic — clearly not production-grade, and I say so in the
code and README rather than dressing it up.

## Data model

Three tables: `users`, `documents`, `document_shares`. `document_shares` is
a join table (`documentId`, `userId`, `permission`) with a unique constraint
on `(documentId, userId)` so sharing is idempotent — sharing with the same
person twice just updates their permission level rather than creating
duplicate rows.

Access control is centralized in one pure function,
`getAccessLevel(doc, shares, userId) → "owner" | "edit" | "view" | null`,
used by every API route that touches a document. Centralizing it in one
place — rather than re-deriving "does this user have access" inline in each
route — is what let me unit test it directly and catch a real bug during
this build (an earlier version of the permission check treated any
unrecognized `permission` string as `"edit"` rather than the safer `"view"`;
the test suite in `src/lib/__tests__/permissions.test.ts` caught it before
it shipped).

## What I deliberately did not build

- **Real-time collaboration.** The "right" way to do this is a CRDT
  (Yjs is the standard choice) synced over WebSockets, with TipTap's
  official Yjs collaboration extension. That's a meaningful chunk of new
  infrastructure (a WebSocket server or a hosted service like Liveblocks/
  y-sweet, presence tracking, conflict-free merge logic) — I judged it as
  the highest-value *next* increment, not something to half-build inside
  this timebox. Right now, two people editing the same document
  simultaneously will have the second autosave silently overwrite the
  first (last-write-wins). That's an explicit, documented gap.
- **Version history / undo beyond the current session.** Each autosave
  overwrites `content` in place. A real version history needs either
  append-only snapshots or an operational log — both are more schema and
  UI than the timebox allowed.
- **Granular sharing (comment-only, link-based sharing, org-wide
  defaults).** Two levels (edit/view) demonstrate the mechanism without
  over-building permission UI nobody asked for.
- **Optimistic UI / conflict banners.** Autosave is debounced (~800ms) but
  the UI doesn't currently warn a user if their save failed due to a
  concurrent edit from someone else. It does show "Save failed" if the
  network request itself errors.

## Where I'd add depth next (2–4 hours)

In priority order: (1) optimistic concurrency — a `version` integer on
`documents`, checked-and-incremented on every PATCH, so a stale write is
rejected instead of silently overwritten; (2) real-time presence via Yjs,
since it's the single feature that would make this feel like an actual
collaborative editor rather than a shared document; (3) basic version
history as append-only snapshots with a simple "restore" action.
