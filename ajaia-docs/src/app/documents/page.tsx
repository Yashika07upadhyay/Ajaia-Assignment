"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface DocSummary {
  id: string;
  title: string;
  updatedAt: string;
  owner: { id: string; name: string; email: string };
  myPermission?: string;
}

interface SessionUser {
  id: string;
  name: string;
  email: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function DocumentsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<SessionUser | null>(null);
  const [owned, setOwned] = useState<DocSummary[]>([]);
  const [shared, setShared] = useState<DocSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      setUser(meData.user);

      const docsRes = await fetch("/api/documents");
      if (!docsRes.ok) throw new Error("Failed to load documents");
      const docsData = await docsRes.json();
      setOwned(docsData.owned || []);
      setShared(docsData.shared || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createDocument() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      if (!res.ok) throw new Error("Failed to create document");
      const data = await res.json();
      router.push(`/documents/${data.document.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create document");
      setCreating(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      router.push(`/documents/${data.document.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "32px 24px 80px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 32,
        }}
      >
        <div style={{ fontFamily: "var(--font-display)", fontSize: 24 }}>Ajaia Docs</div>
        {user && (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              Signed in as <strong>{user.name}</strong>
            </span>
            <button className="btn btn-ghost" onClick={logout}>
              Sign out
            </button>
          </div>
        )}
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div style={{ display: "flex", gap: 10, marginBottom: 32 }}>
        <button className="btn btn-primary" onClick={createDocument} disabled={creating}>
          {creating ? "Creating…" : "+ New document"}
        </button>
        <button
          className="btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Importing…" : "Upload file"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.docx"
          onChange={handleUpload}
          style={{ display: "none" }}
        />
        <span style={{ alignSelf: "center", fontSize: 12, color: "var(--ink-faint)" }}>
          Supports .txt, .md, .docx (text only — docx formatting isn't preserved)
        </span>
      </div>

      {loading ? (
        <div style={{ color: "var(--ink-muted)" }}>Loading documents…</div>
      ) : (
        <>
          <Section title="My documents" empty="You haven't created any documents yet.">
            {owned.map((d) => (
              <DocRow key={d.id} doc={d} kind="owner" />
            ))}
          </Section>

          <Section title="Shared with me" empty="No documents have been shared with you yet.">
            {shared.map((d) => (
              <DocRow key={d.id} doc={d} kind="shared" />
            ))}
          </Section>
        </>
      )}
    </main>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode;
}) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section style={{ marginBottom: 32 }}>
      <h2 style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-muted)", marginBottom: 10 }}>
        {title}
      </h2>
      {hasChildren ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>
      ) : (
        <div
          className="card"
          style={{ padding: 20, color: "var(--ink-faint)", fontSize: 14, textAlign: "center" }}
        >
          {empty}
        </div>
      )}
    </section>
  );
}

function DocRow({ doc, kind }: { doc: DocSummary; kind: "owner" | "shared" }) {
  return (
    <a
      href={`/documents/${doc.id}`}
      className="card"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "14px 18px",
        textDecoration: "none",
        color: "var(--ink)",
      }}
    >
      <div>
        <div style={{ fontWeight: 600 }}>{doc.title}</div>
        <div style={{ fontSize: 12, color: "var(--ink-faint)", marginTop: 2 }}>
          {kind === "shared" ? `Shared by ${doc.owner.name} · ` : ""}
          Updated {formatDate(doc.updatedAt)}
        </div>
      </div>
      <span className={`stamp ${kind === "owner" ? "owner" : ""}`}>
        {kind === "owner" ? "Owned" : doc.myPermission === "view" ? "View only" : "Shared · Edit"}
      </span>
    </a>
  );
}
