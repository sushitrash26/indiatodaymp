"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";
export default function Share({ slug, title, canonical }) {
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  function markCopied(text) {
    setMessage(text);
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2000);
  }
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
        type="button"
        data-slot="instagram"
        data-target={slug}
        aria-label="Instagram पर शेयर करें"
        onClick={async () => {
          const shareUrl = url("instagram");
          if (navigator.share) {
            try {
              await navigator.share({ title, text: title, url: shareUrl });
              return;
            } catch (err) {
              if (err?.name === "AbortError") return;
            }
          }
          try {
            await navigator.clipboard.writeText(`${title}\n${shareUrl}`);
            setMessage("लिंक कॉपी हुआ — Instagram पर पेस्ट करें");
          } catch {
            setMessage(shareUrl);
          }
          window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
        }}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
          <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.75 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/>
        </svg> Instagram
      </button>
      <button
        type="button"
        className={copied ? "copied" : undefined}
        aria-label="लिंक कॉपी करें"
        data-slot="copy-link"
        data-target={slug}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url("shared-link"));
            markCopied("लिंक कॉपी हुआ");
          } catch {
            setMessage(url("shared-link"));
          }
        }}
      >
        {copied ? <Check size={16} /> : <Link2 size={16} />}
      </button>
      <small role="status">{message}</small>
    </div>
  );
}
