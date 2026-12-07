"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function sanitizeClone(source) {
  const clone = source.cloneNode(true);
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  clone.querySelectorAll("video, audio").forEach((media) => media.pause?.());
  return clone;
}

export default function BookTurn({ children, disabled = false }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const routeKey = pathname + (search ? "?" + search : "");

  const mainRef = useRef(null);
  const frontHostRef = useRef(null);
  const prevRouteRef = useRef(routeKey);
  const pendingRef = useRef(null);
  const activeSnapshotRef = useRef(null);
  const flipSeqRef = useRef(0);
  const clearTimerRef = useRef(null);

  const [flip, setFlip] = useState(null);

  useEffect(() => {
    if (disabled) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function onClickCapture(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api") || url.pathname.startsWith("/media")) {
        return;
      }
      const nextKey = url.pathname + url.search;
      const currentKey = window.location.pathname + window.location.search;
      if (nextKey === currentKey) return;

      const mainEl = mainRef.current;
      if (!mainEl) return;

      const rect = mainEl.getBoundingClientRect();
      const offsetTop = Math.max(0, -rect.top);
      const direction = url.pathname === "/" && window.location.pathname !== "/" ? "backward" : "forward";

      clearTimeout(pendingRef.current?.expire);
      pendingRef.current = {
        node: sanitizeClone(mainEl),
        offsetTop,
        height: Math.min(window.innerHeight, Math.max(420, rect.height)),
        direction,
        expire: setTimeout(() => {
          pendingRef.current = null;
        }, 5000),
      };
    }

    document.addEventListener("click", onClickCapture, true);
    return () => document.removeEventListener("click", onClickCapture, true);
  }, [disabled]);

  useLayoutEffect(() => {
    if (disabled) return;
    if (prevRouteRef.current === routeKey) return;
    prevRouteRef.current = routeKey;

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pendingRef.current = null;
      return;
    }

    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending?.expire) clearTimeout(pending.expire);
    clearTimeout(clearTimerRef.current);

    if (pending?.node) {
      activeSnapshotRef.current = pending;
      setFlip({
        id: ++flipSeqRef.current,
        direction: pending.direction,
        height: pending.height,
        offsetTop: pending.offsetTop,
        hasLeaf: true,
      });
    } else {
      activeSnapshotRef.current = null;
      setFlip({
        id: ++flipSeqRef.current,
        direction: "backward",
        hasLeaf: false,
      });
    }

    clearTimerRef.current = setTimeout(() => {
      activeSnapshotRef.current = null;
      setFlip(null);
    }, 860);
  }, [routeKey, disabled]);

  useLayoutEffect(() => {
    if (!flip?.hasLeaf || !frontHostRef.current || !activeSnapshotRef.current?.node) return;
    frontHostRef.current.replaceChildren(activeSnapshotRef.current.node);
  }, [flip]);

  useEffect(() => () => clearTimeout(clearTimerRef.current), []);

  function finishFlip() {
    clearTimeout(clearTimerRef.current);
    activeSnapshotRef.current = null;
    setFlip(null);
  }

  return (
    <div className={"book-stage" + (flip ? ` book-turning ${flip.direction}` : "")}>
      <main
        id="content"
        ref={mainRef}
        className={flip ? "book-page-under" : undefined}
      >
        {children}
      </main>
      {flip?.hasLeaf && (
        <div
          key={`leaf-${flip.id}`}
          className={`book-leaf ${flip.direction}`}
          style={{ height: `${flip.height}px` }}
          aria-hidden="true"
          inert={true}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) finishFlip();
          }}
        >
          <div className="book-leaf-face book-leaf-front">
            <div
              className="book-leaf-scroll"
              ref={frontHostRef}
              style={{ transform: `translateY(-${flip.offsetTop}px)` }}
            />
          </div>
          <div className="book-leaf-face book-leaf-back" />
        </div>
      )}
      {flip && <div className={`book-cast-shadow ${flip.direction}`} aria-hidden="true" />}
    </div>
  );
}
