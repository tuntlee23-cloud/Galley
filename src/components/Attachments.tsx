"use client";

import { useState } from "react";

type AttachmentItem = {
  id: string;
  filename: string;
  storedPath: string;
  sizeBytes: number;
  mimeType: string;
};

export default function Attachments({
  entityType,
  entityId,
  initial,
  canUpload,
}: {
  entityType: string;
  entityId: string;
  initial: AttachmentItem[];
  canUpload: boolean;
}) {
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initial);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("entityType", entityType);
      fd.append("entityId", entityId);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }
      const data = await res.json();
      setAttachments((prev) => [
        ...prev,
        { id: data.id, filename: data.filename, storedPath: data.storedPath, sizeBytes: file.size, mimeType: file.type },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const fmt = (bytes: number) =>
    bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

  return (
    <div style={{ marginTop: "0.75rem" }}>
      <div style={{ fontWeight: 600, fontSize: "0.8rem", color: "var(--muted)", marginBottom: "0.4rem" }}>
        ATTACHMENTS
      </div>
      {attachments.length === 0 ? (
        <p className="muted" style={{ fontSize: "0.85rem" }}>No attachments.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {attachments.map((a) => (
            <li key={a.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "0.3rem" }}>
              <a href={a.storedPath} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", textDecoration: "underline", fontSize: "0.85rem" }}>
                {a.filename}
              </a>
              <span className="muted">({fmt(a.sizeBytes)})</span>
            </li>
          ))}
        </ul>
      )}
      {canUpload && (
        <div style={{ marginTop: "0.5rem" }}>
          <label style={{ fontSize: "0.85rem", cursor: "pointer", color: "var(--primary)", textDecoration: "underline" }}>
            {uploading ? "Uploading…" : "+ Attach file"}
            <input type="file" onChange={handleUpload} disabled={uploading} style={{ display: "none" }} />
          </label>
          {error && <p className="error-text" style={{ marginTop: "0.25rem" }}>{error}</p>}
        </div>
      )}
    </div>
  );
}
