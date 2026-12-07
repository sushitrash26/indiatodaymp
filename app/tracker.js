"use client";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
function channel(ref, campaign) {
  if (["whatsapp", "shared-link"].includes(campaign)) return campaign;
  if (campaign === "facebook" || campaign === "instagram") return "social";
  if (!ref) return "direct";
  try {
    const host = new URL(ref).hostname;
    if (host === location.hostname) return "internal";
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(host))
      return "search";
    if (
      /(^|\.)(facebook\.com|instagram\.com|t\.co|x\.com|youtube\.com)$/.test(
        host,
      )
    )
      return "social";
  } catch {}
  return "referral";
}
export default function Tracker() {
  const path = usePathname(),
    query = useSearchParams().toString(),
    previous = useRef(null);
  useEffect(() => {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
    const key = path + "?" + query;
    if (previous.current?.key !== key) {
      previous.current = {
        key,
        id: crypto.randomUUID(),
        source: channel(
          previous.current ? location.origin : document.referrer,
          new URLSearchParams(query).get("utm_source"),
        ),
      };
    }
    const { id, source } = previous.current,
      seen = new Set();
    function record(type, slot = "", target = "") {
      const payload = JSON.stringify({
        id,
        type,
        page: path,
        slot,
        target,
        source,
      });
      fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
    function impression(el) {
      const { slot, target } = el.dataset,
        k = slot + ":" + target;
      if (!seen.has(k)) {
        seen.add(k);
        record("impression", slot, target);
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (document.visibilityState !== "visible") return;
        for (const entry of entries)
          if (entry.intersectionRatio >= 0.5) {
            impression(entry.target);
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.5 },
    );
    function observe() {
      document
        .querySelectorAll("[data-slot][data-target]")
        .forEach((el) => observer.observe(el));
    }
    observe();
    record("view");
    function clicked(e) {
      const el = e.target.closest?.("[data-slot][data-target]");
      if (el) {
        impression(el);
        record("click", el.dataset.slot, el.dataset.target);
      }
    }
    document.addEventListener("click", clicked, true);
    let timer,
      start = 0,
      remaining = 15000;
    function visible() {
      if (!path.startsWith("/story/") || remaining <= 0) return;
      if (document.hidden) {
        clearTimeout(timer);
        if (start) remaining -= Date.now() - start;
        start = 0;
      } else {
        observe();
        start = Date.now();
        timer = setTimeout(() => {
          record("read15");
          remaining = 0;
        }, remaining);
      }
    }
    visible();
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("click", clicked, true);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [path, query]);
  return null;
}
