"use client";

import { useEffect, useState } from "react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Share {
  id: string;
  userId: string;
  permission: string;
  user: User;
}

export default function ShareDialog({
  documentId,
  ownerId,
  currentUserId,
  onClose,
}: {
  documentId: string;
  ownerId: string;
  currentUserId: string;
  onClose: () => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [shares, setShares] = useState<Share[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [permission, setPermission] = useState("edit");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [usersRes, sharesRes] = await Promise.all([
      fetch("/api/users").then((r) => r.json()),
      fetch(`/api/documents/${documentId}/share`).then((r) => r.json()),
    ]);
    setUsers(usersRes.users || []);
    setShares(sharesRes.shares || []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shareable = users.filter(
    (u) => u.id !== ownerId && !shares.some((s) => s.userId === u.id)
  );

  async function addShare() {
    if (!selectedUserId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId, permission }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to share");
      setSelectedUserId("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to share");
    } finally {
      setBusy(false);
    }
  }

  async function removeShare(userId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/share?userId=${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove access");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove access");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(31,36,33,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: 440, padding: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 20 }}>Share</h3>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && <div className="error-banner" style={{ marginTop: 16 }}>{error}</div>}

        <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="btn"
            style={{ flex: 1 }}
          >
            <option value="">Choose a person…</option>
            {shareable.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
          <select
            value={permission}
            onChange={(e) => setPermission(e.target.value)}
            className="btn"
          >
            <option value="edit">Can edit</option>
            <option value="view">Can view</option>
          </select>
          <button className="btn btn-primary" onClick={addShare} disabled={!selectedUserId || busy}>
            Add
          </button>
        </div>

        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 12, color: "var(--ink-muted)", marginBottom: 8 }}>
            People with access
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px solid var(--line)",
            }}
          >
            <span>Owner ({currentUserId === ownerId ? "you" : "them"})</span>
            <span className="stamp owner">Owner</span>
          </div>
          {shares.length === 0 && (
            <div style={{ color: "var(--ink-faint)", fontSize: 13, padding: "10px 0" }}>
              Not shared with anyone yet.
            </div>
          )}
          {shares.map((s) => (
            <div
              key={s.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 0",
                borderBottom: "1px solid var(--line)",
              }}
            >
              <span>
                {s.user.name}{" "}
                <span style={{ color: "var(--ink-faint)", fontSize: 12 }}>
                  · {s.permission === "view" ? "can view" : "can edit"}
                </span>
              </span>
              <button
                className="btn btn-ghost"
                style={{ color: "var(--danger)" }}
                onClick={() => removeShare(s.userId)}
                disabled={busy}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
