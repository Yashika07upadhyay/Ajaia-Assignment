"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import ShareDialog from "@/components/ShareDialog";

const Editor = dynamic(() => import("@/components/Editor"), { ssr: false });

type SaveState = "idle" | "saving" | "saved" | "error";

interface DocumentData {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  owner: { id: string; name: string; email: string };
}

export default function DocumentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const documentId = params.id;

  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [accessLevel, setAccessLevel] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [shareOpen, setShareOpen] = useState(false);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestContent = useRef<unknown>(null);

  useEffect(() => {
    async function load() {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      setCurrentUserId(meData.user.id);

      const res = await fetch(`/api/documents/${documentId}`);
      if (res.status === 404) {
        setLoadError("This document doesn't exist, or may have been deleted.");
        setLoading(false);
        return;
      }
      if (res.status === 403) {
        setLoadError("You don't have access to this document.");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setDoc(data.document);
      setAccessLevel(data.accessLevel);
      setTitle(data.document.title);
      setLoading(false);
    }
    load();
  }, [documentId, router]);

  const saveTitle = useCallback(
    async (newTitle: string) => {
      if (!newTitle.trim()) return;
      setSaveState("saving");
      try {
        const res = await fetch(`/api/documents/${documentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: newTitle.trim() }),
        });
        if (!res.ok) throw new Error();
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [documentId]
  );

  const saveContent = useCallback(
    async (json: unknown) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/documents/${documentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: JSON.stringify(json) }),
        });
        if (!res.ok) throw new Error();
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [documentId]
  );

  function handleContentChange(json: unknown) {
    latestContent.current = json;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveContent(latestContent.current);
    }, 800);
  }

  function handleTitleBlur() {
    if (doc && title.trim() && title.trim() !== doc.title) {
      saveTitle(title);
    } else if (!title.trim() && doc) {
      setTitle(doc.title);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this document? This cannot be undone.")) return;
    const res = await fetch(`/api/documents/${documentId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/documents");
    } else {
      alert("Failed to delete document.");
    }
  }

  if (loading) {
    return <main style={{ padding: 40, color: "var(--ink-muted)" }}>Loading…</main>;
  }

  if (loadError || !doc) {
    return (
      <main style={{ maxWidth: 600, margin: "60px auto", padding: 24, textAlign: "center" }}>
        <div className="error-banner">{loadError}</div>
        <a href="/documents" className="btn">
          ← Back to documents
        </a>
      </main>
    );
  }

  const isOwner = accessLevel === "owner";
  const canEdit = accessLevel === "owner" || accessLevel === "edit";

  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: "24px 24px 100px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <a href="/documents" className="btn btn-ghost">
          ← Documents
        </a>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <SaveIndicator state={saveState} readOnly={!canEdit} />
          {isOwner && (
            <button className="btn" onClick={() => setShareOpen(true)}>
              Share
            </button>
          )}
          {isOwner && (
            <button className="btn btn-danger" onClick={handleDelete}>
              Delete
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="stamp" style={{ marginBottom: 12 }}>
          View only — {doc.owner.name} hasn't given you edit access
        </div>
      )}

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleBlur}
        disabled={!canEdit}
        aria-label="Document title"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 32,
          border: "none",
          background: "transparent",
          width: "100%",
          padding: "8px 4px",
          marginBottom: 12,
          outline: "none",
        }}
      />

      <Editor
        content={JSON.parse(doc.content)}
        editable={canEdit}
        onChange={handleContentChange}
      />

      {shareOpen && currentUserId && (
        <ShareDialog
          documentId={documentId}
          ownerId={doc.ownerId}
          currentUserId={currentUserId}
          onClose={() => setShareOpen(false)}
        />
      )}
    </main>
  );
}

function SaveIndicator({ state, readOnly }: { state: SaveState; readOnly: boolean }) {
  if (readOnly) return null;
  const label =
    state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Save failed" : "";
  if (!label) return null;
  return (
    <span
      style={{
        fontSize: 12,
        color: state === "error" ? "var(--danger)" : "var(--ink-faint)",
      }}
    >
      {label}
    </span>
  );
}
