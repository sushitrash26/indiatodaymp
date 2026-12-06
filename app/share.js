"use client";
import { useState } from "react";
import { Link2 } from "lucide-react";
export default function Share({ slug, title, canonical }) {
  const [message, setMessage] = useState("");
  function url(source) {
    const u = new URL(canonical);
    u.searchParams.set("utm_source", source);
    return u.href;
  }
  return (
    <div className="share">
      <a href={"https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url("facebook"))}
        target="_blank" rel="noopener noreferrer" data-slot="facebook" data-target={slug}
        aria-label="Facebook पर शेयर करें">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
          <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.03 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z"/>
        </svg> Facebook
      </a>
      <a href={"https://wa.me/?text=" + encodeURIComponent(title + "\n" + url("whatsapp"))}
        target="_blank" rel="noopener noreferrer" data-slot="whatsapp" data-target={slug}
        aria-label="WhatsApp पर शेयर करें">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M12 1a11 11 0 0 0-9.6 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1Zm0 2a9 9 0 1 1-4.9 16.6l-3.3.9.9-3.2A9 9 0 0 1 12 3Zm-3.8 4c-.7 0-1.5.9-1.5 2.2 0 2.8 4.2 7.5 8.1 7.5 1.3 0 2.4-1 2.4-2.1 0-.3-.2-.4-.5-.6l-2-1c-.3-.1-.5 0-.7.3l-.8.9c-.2.2-.4.2-.7.1a7.6 7.6 0 0 1-3.3-2.9c-.2-.3-.1-.4.1-.6l.6-.8c.2-.3.2-.4.1-.7l-.9-2c-.1-.3-.3-.4-.9-.3Z"/>
        </svg> WhatsApp
      </a>
      <button
        aria-label="लिंक कॉपी करें"
        data-slot="copy-link"
        data-target={slug}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url("shared-link"));
            setMessage("लिंक कॉपी हुआ");
          } catch {
            setMessage(url("shared-link"));
          }
        }}
      >
        <Link2 size={16} />
      </button>
      <small role="status">{message}</small>
    </div>
  );
}
