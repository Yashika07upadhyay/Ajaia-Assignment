import { cookies } from "next/headers";
import { getUserById } from "@/lib/repo";

// This app uses intentionally lightweight, mocked auth: seeded users,
// no passwords. Logging in sets a cookie containing the user's id.
// This is NOT production-grade auth — see ARCHITECTURE.md for the tradeoff.
export const SESSION_COOKIE = "ajaia_uid";

export function getSessionUserId(): string | null {
  const store = cookies();
  const val = store.get(SESSION_COOKIE)?.value;
  return val || null;
}

export function getSessionUser() {
  const id = getSessionUserId();
  if (!id) return null;
  return getUserById(id);
}
