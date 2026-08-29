# AI Workflow Note

**Read this before submitting.** This file is a starting draft, not a
finished submission. It honestly describes what the AI (Claude, used
directly in a chat/agentic coding session) actually did. The assignment
asks specifically how *you* verified correctness and UX quality — I can't
truthfully fill that part in for you, because that verification needs to
be yours. The sections marked `[YOUR NOTES]` are where you should replace
this text with your own account after you've actually clicked through the
app yourself. Submitting this file with those placeholders unedited would
misrepresent your review process to the reviewer, which defeats the point
of the disclosure the assignment is asking for.

## Which AI tools were used

Claude (Anthropic), used directly in an agentic chat session with file
read/write and command execution tools — not a code-completion plugin.
The entire scaffold (Next.js app, SQLite data layer, API routes, TipTap
editor integration, styling, tests, and this documentation) was generated
this way, iterating in the same session where I could run `npm run build`,
run the app, and hit real API endpoints with `curl` to check behavior
before considering something done.

## Where AI materially sped up the work

- **Boilerplate that carries no judgment**: Next.js route handler
  scaffolding, TipTap toolbar wiring, CSS for the editor/dashboard/share
  dialog. None of this required product decisions — it's mechanical, and
  writing it by hand would have eaten most of the timebox without adding
  signal about engineering judgment.
- **Fast iteration on a real failure**: the first data-layer choice was
  Prisma, which failed during `npm install` because its postinstall step
  needs to download a native binary from `binaries.prisma.sh`, and that
  domain wasn't reachable in the sandboxed environment. Rather than losing
  time to that, the AI swapped the entire data layer to `better-sqlite3`
  (a dependency-light native module with no extra network calls) and
  re-verified the build in the same session. That's the kind of dead-end
  you want AI to absorb quickly rather than a human debugging an
  environment-specific install failure for 30 minutes.
- **Test-writing for pure functions**: `getAccessLevel` (permission
  resolution) and `textToTiptapDoc` (file import parsing) were both
  written first as small, dependency-free functions specifically so they
  could be unit tested cheaply, and the tests were generated alongside
  them.

## What AI-generated output was changed or rejected

- **A real permission bug, caught by the tests, not by inspection.** The
  first version of `getAccessLevel` treated any share `permission` value
  that wasn't exactly `"view"` as `"edit"` — so a malformed or unexpected
  permission string would silently grant edit access. Writing the test
  `"treats any unrecognized permission string as ..."` surfaced this, and
  the logic was changed to default to the safer `"view"` level instead.
  This is the single most important verification step in the whole build:
  it's a real access-control bug that a "looks right" skim of the code
  would not have caught.
- **A silent caching bug in `/api/users`.** Because that route doesn't
  read cookies, Next.js statically pre-rendered it at build time — before
  the database had been seeded — and served that empty, stale response
  forever afterward. This was only caught by actually running the built
  app and hitting the endpoint with `curl`, not by reading the code. Fixed
  by forcing the route dynamic (`export const dynamic = "force-dynamic"`).
- **`.docx` import scope**: the AI's first instinct was to attempt to
  preserve `.docx` formatting (bold/italic runs) via an HTML-to-TipTap
  conversion, which would have required a server-side DOM (jsdom) and
  added real complexity and failure surface for a file-import feature that
  is a small part of the assignment. That was rejected in favor of
  text-only extraction via `mammoth.extractRawText`, with the limitation
  stated plainly in the UI and README rather than hidden.

## How correctness was verified

What was actually done in this session, mechanically:
- `npm run build` run to completion (TypeScript strict mode, no
  `ignoreBuildErrors`) after every structural change.
- The seeded app was started with `npm run start` and driven end-to-end
  with `curl` against the real API: login as each seeded user, create a
  document, rename it, edit its content, share it view-only, confirm the
  viewer gets `403` on a `PATCH`, confirm a user with no share gets `403`
  on `GET`, upload a `.txt` file and confirm heading/bullet parsing,
  delete as owner, confirm delete as non-owner is rejected.
- `npm test` (Vitest) run to a clean pass — 18 tests across the two
  pure-logic modules.

## `[YOUR NOTES]` — replace this section before submitting

The AI drove the build and the automated checks above. It has **not**:
clicked through the actual browser UI (the editor toolbar, the share
dialog, the upload button, sign-in/sign-out) the way a real user would;
judged whether the editing experience actually *feels* usable and
coherent, as the brief asks; or recorded the walkthrough video, deployed
the live URL, or reviewed the diff line-by-line the way you'd want to
before putting your name on it.

Before you submit, actually do that, then replace this section with your
own honest account: what you personally clicked through in the browser,
anything that felt off or that you changed, and anything you'd flag to a
reviewer as still rough. That's the part of this note a reviewer will
weight most, and it's the one part I genuinely can't write truthfully on
your behalf.
