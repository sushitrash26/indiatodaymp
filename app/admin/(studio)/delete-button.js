"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, X } from "lucide-react";

export default function DeleteStoryButton({
  slug,
  title,
  compact = false,
  disabled = false,
  redirectTo = "",
  onError,
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (busy || !slug) return;
    setBusy(true);
    try {
      const response = await fetch("/api/posts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (response.status === 403) {
        throw new Error("Session expired. Sign in again, then retry.");
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Delete failed.");
      setConfirming(false);
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch (error) {
      setConfirming(false);
      if (onError) onError(error.message);
      else window.alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (confirming) {
    return (
      <span className="delete-confirm" role="group" aria-label={`Confirm deleting ${title || "story"}`}>
        <button
          type="button"
          className="delete-confirm-yes"
          disabled={busy}
          onClick={remove}
        >
          {busy ? "Deleting…" : compact ? "Delete?" : "Confirm delete"}
        </button>
        <button
          type="button"
          className="delete-confirm-no"
          disabled={busy}
          aria-label="Cancel delete"
          onClick={() => setConfirming(false)}
        >
          <X size={14} />
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      className={compact ? "delete-btn compact" : "delete-btn"}
      disabled={disabled || busy}
      aria-label={`Delete ${title || "story"}`}
      title={`Delete ${title || "story"}`}
      onClick={() => setConfirming(true)}
    >
      <Trash2 size={15} />
      {!compact && <span>Delete story</span>}
    </button>
  );
}
