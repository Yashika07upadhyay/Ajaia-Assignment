"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface User {
  id: string;
  name: string;
  email: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingInId, setSigningInId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => setError("Could not load users. Is the database seeded? Run `npm run db:seed`."))
      .finally(() => setLoading(false));
  }, []);

  async function signIn(userId: string) {
    setSigningInId(userId);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Sign in failed");
      }
      router.push("/documents");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed");
      setSigningInId(null);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div className="card" style={{ width: 420, padding: 32 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 28, marginBottom: 4 }}>
          Ajaia Docs
        </div>
        <p style={{ color: "var(--ink-muted)", marginTop: 0, marginBottom: 24, fontSize: 14 }}>
          This demo uses seeded accounts instead of passwords. Pick who you'd like to sign
          in as.
        </p>

        {error && <div className="error-banner">{error}</div>}

        {loading && <div style={{ color: "var(--ink-muted)" }}>Loading accounts…</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {users.map((u) => (
            <button
              key={u.id}
              className="btn"
              disabled={signingInId !== null}
              onClick={() => signIn(u.id)}
              style={{ justifyContent: "space-between", padding: "12px 16px" }}
            >
              <span>
                <strong>{u.name}</strong>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{u.email}</div>
              </span>
              <span>{signingInId === u.id ? "Signing in…" : "Sign in →"}</span>
            </button>
          ))}
        </div>

        {!loading && users.length === 0 && !error && (
          <div style={{ color: "var(--ink-muted)", fontSize: 14 }}>
            No seeded users found. Run <code>npm run db:seed</code> and refresh.
          </div>
        )}
      </div>
    </main>
  );
}
