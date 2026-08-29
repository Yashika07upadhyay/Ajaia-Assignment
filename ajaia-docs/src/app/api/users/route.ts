import { NextResponse } from "next/server";
import { listUsers } from "@/lib/repo";

// This route reads from the database but doesn't touch cookies/headers,
// so Next.js would otherwise statically pre-render (and cache) it at
// build time. Force it dynamic so it always reflects current data.
export const dynamic = "force-dynamic";

export async function GET() {
  const users = listUsers().map((u) => ({ id: u.id, name: u.name, email: u.email }));
  return NextResponse.json({ users });
}
