"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoryList } from "@/app/components";

export default function RelatedFeed({ initial, exclude, desk, limit = 4 }) {
  const [items, setItems] = useState(initial.items);
  const [next, setNext] = useState(initial.next);
  const [status, setStatus] = useState("idle");
  const sentinel = useRef(null);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (!next || busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const query = new URLSearchParams({
        exclude,
        desk: desk || "",
        after: JSON.stringify(next),
        limit: String(limit),
      });
      const response = await fetch("/api/related?" + query);
      if (!response.ok) throw new Error();
      const page = await response.json();
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.slug));
        return previous.concat(page.items.filter((item) => !seen.has(item.slug)));
      });
      setNext(page.next);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [desk, exclude, limit, next]);

  useEffect(() => {
    if (!next || status !== "idle" || !window.IntersectionObserver || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) load();
      },
      { rootMargin: "160px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [load, next, status]);

  return (
    <>
      <StoryList items={items} slot="related" />
      {next && (
        <button
          type="button"
          className="more picks-more"
          ref={sentinel}
          disabled={status === "loading"}
          onClick={load}
        >
          {status === "loading"
            ? "खबरें लोड हो रही हैं…"
            : status === "error"
              ? "फिर कोशिश करें"
              : "और खबरें देखें"}
        </button>
      )}
    </>
  );
}
