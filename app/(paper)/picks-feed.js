"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Cover, StoryLink } from "@/app/components";
import { desks } from "@/app/news";
import AdPlaceholder from "@/app/ad-placeholder";

export default function PicksFeed({ initial, lead, limit = 3 }) {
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
      const query = new URLSearchParams({ lead, after: JSON.stringify(next), limit: String(limit) });
      const response = await fetch("/api/picks?" + query);
      if (!response.ok) throw new Error();
      const page = await response.json();
      setItems(previous => {
        const seen = new Set(previous.map(item => item.slug));
        return previous.concat(page.items.filter(item => !seen.has(item.slug)));
      });
      setNext(page.next);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [lead, limit, next]);

  useEffect(() => {
    if (!next || status !== "idle" || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load();
    }, { rootMargin: "160px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [load, next, status]);

  return (
    <>
      <div className="cards picks-feed">
        {items.map((story, index) => (
          <Fragment key={story.slug}>
            <StoryLink story={story} slot="editors-pick" style={{ "--i": index % limit }}>
              {story.cover && (
                <span className="card-photo">
                  <Cover story={story} loading="lazy" />
                </span>
              )}
              <div className="card-meta"><span>{desks[story.desk]}</span>{story.topic}</div>
              <h3>{story.title}</h3>
            </StoryLink>
            <AdPlaceholder placement={(index + 1) % 3 === 0 || index === items.length - 1 ? "feed" : "mobile-feed"} />
          </Fragment>
        ))}
      </div>
      {next && <button type="button" className="more picks-more" ref={sentinel} disabled={status === "loading"} onClick={load}>
        {status === "loading" ? "खबरें लोड हो रही हैं…" : status === "error" ? "फिर कोशिश करें" : "और खबरें देखें"}
      </button>}
    </>
  );
}
