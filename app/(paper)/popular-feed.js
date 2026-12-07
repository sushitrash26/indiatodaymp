"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cover, StoryLink } from "@/app/components";
import { desks } from "@/app/news";

export default function PopularFeed({ initial, limit = 4 }) {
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
        after: JSON.stringify(next),
        limit: String(limit),
      });
      const response = await fetch("/api/popular?" + query);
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
  }, [limit, next]);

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
      <ol className="popular-feed">
        {items.map((s, index) => (
          <li key={s.slug} style={{ "--i": index % limit }}>
            <StoryLink story={s} slot="most-read" className="popular-item">
              {s.cover && (
                <span className="popular-photo">
                  <Cover story={s} loading="lazy" />
                </span>
              )}
              <span className="popular-meta">
                {desks[s.desk]}
                {s.topic ? ` · ${s.topic}` : ""}
              </span>
              <strong>{s.title}</strong>
            </StoryLink>
          </li>
        ))}
      </ol>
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
              : "और लोकप्रिय खबरें देखें"}
        </button>
      )}
    </>
  );
}
